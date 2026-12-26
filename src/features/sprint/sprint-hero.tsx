import type { ReactNode } from 'react';

import type { SprintTimeLeft, SprintWorkSummary } from '@core/domain';
import { Skeleton } from '@/components/ui/skeleton';
import { counted, hoursText } from '@/features/sprint/sprint-text';
import type { SprintCapacity } from '@/features/sprint/use-sprint-capacity';

function Hero({
  label,
  title,
  hint,
  children,
}: {
  label: string;
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className="space-y-4 rounded-[1.75rem] bg-primary p-5 text-primary-foreground"
    >
      <div>
        <h2 className="text-[2.5rem] leading-11 font-extrabold tracking-tight text-balance">
          {title}
        </h2>
        {hint ? <p className="mt-1 text-[0.9375rem] leading-5.5">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Will I finish in time? The answer first, then the two numbers behind it. */
export function MySprintHero({
  summary,
  capacity: { time, incomplete },
}: {
  summary: SprintWorkSummary;
  capacity: SprintCapacity;
}) {
  const label = 'Your sprint';
  if (!time)
    return (
      <div role="status">
        <span className="sr-only">Working out your time left…</span>
        <Skeleton className="h-44 rounded-[1.75rem]" />
      </div>
    );
  const { remainingHours, unplannedCount } = summary;
  const { title, hint } = verdict(summary, time);
  const caveats = [
    unplannedCount > 0
      ? `${counted(unplannedCount, 'item has', 'items have')} no remaining hours, so the real total is higher.`
      : '',
    incomplete && !time.ended
      ? 'Days off or today’s logged hours could not be read, so check your time.'
      : '',
  ].filter(Boolean);
  const scale = Math.max(remainingHours, time.hours);
  const over = Math.max(0, remainingHours - time.hours);
  const part = (hours: number) => ({ width: `${(100 * hours) / scale}%` });

  return (
    <Hero label={label} title={title} hint={hint}>
      {time.ended || scale === 0 ? null : (
        <div className="space-y-2">
          {/* The full track is my time. Work that doesn't fit is coral. */}
          <div
            aria-hidden
            className="flex h-4 gap-0.5 overflow-hidden rounded-full bg-primary-foreground/25"
          >
            <span className="bg-primary-foreground" style={part(remainingHours - over)} />
            {over > 0 ? <span className="min-w-2 flex-1 bg-alert" /> : null}
          </div>
          <Pair
            items={[
              [remainingHours, 'work left'],
              [time.hours, 'your time'],
            ]}
          />
        </div>
      )}
      {caveats.map((text) => (
        <p key={text} className="text-sm">
          {text}
        </p>
      ))}
    </Hero>
  );
}

/** For a teammate or the whole team, whose time isn't known: just the work. */
export function OthersSprintHero({
  label,
  remainingHours,
  hint,
}: {
  label: string;
  remainingHours: number;
  hint: string;
}) {
  return <Hero label={label} title={`${hoursText(remainingHours)} left`} hint={hint} />;
}

/** Two numbers at the ends of a bar, each named once. */
export function Pair({ items }: { items: [hours: number, label: string][] }) {
  return (
    <dl className="flex flex-wrap justify-between gap-x-4 text-sm">
      {items.map(([hours, label]) => (
        <div key={label} className="flex flex-row-reverse items-baseline gap-1">
          <dt>{label}</dt>
          <dd className="text-xl leading-7 font-extrabold tabular-nums">
            {hoursText(hours)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function verdict(
  { remainingHours, openCount, closedCount }: SprintWorkSummary,
  time: SprintTimeLeft,
): { title: string; hint: string } {
  if (time.ended)
    return {
      title: 'This sprint has ended',
      hint:
        openCount > 0
          ? `${counted(openCount, 'item is', 'items are')} still open, with ${hoursText(remainingHours)} left.`
          : 'Everything in it is done.',
    };
  if (openCount === 0)
    return {
      title: closedCount > 0 ? 'All done' : 'Nothing planned yet',
      hint: 'Your time until the sprint ends is free.',
    };
  const spare = time.hours - remainingHours;
  if (spare < 0)
    return {
      title: `${hoursText(-spare)} too much`,
      hint: 'Move or shorten something to finish in time.',
    };
  return {
    title: 'On track',
    hint:
      spare > 0
        ? `${hoursText(spare)} to spare before the sprint ends.`
        : 'Your work just fits the time left.',
  };
}
