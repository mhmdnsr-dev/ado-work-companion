import Link from 'next/link';
import { CircleCheck, Flag, TriangleAlert } from 'lucide-react';

import type { SprintTimeLeft, SprintWorkSummary } from '@core/domain';
import { Skeleton } from '@/components/ui/skeleton';
import type { SprintCapacity } from '@/features/sprint/use-sprint-capacity';
import { hoursSourceText } from '@/features/timesheet';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The space doesn't break, so "h" never starts a line. */
const hoursText = (hours: number) => `${formatHours(hours)}\u00a0h`;
const days = (count: number) => `${count} day${count === 1 ? '' : 's'}`;

/** One look per meaning, shared by the figures and the bars. */
const LOOK = {
  estimated: 'bg-state-proposed',
  completed: 'bg-hours',
  remaining: 'bg-action',
  over: 'bg-alert',
  time: 'border-2 border-foreground/60 bg-transparent',
};

/**
 * How the sprint's hours relate: what was estimated, what is done and left, and
 * for me, whether what is left fits the time I have.
 */
export function SprintHours({
  summary,
  capacity,
  isMe,
}: {
  summary: SprintWorkSummary;
  capacity: SprintCapacity;
  isMe: boolean;
}) {
  const { estimatedHours, completedHours, remainingHours, unplannedCount } = summary;
  const { time, hoursPerDay, hoursSource, incomplete } = capacity;
  const showTime = time !== null && !time.ended;
  const over = showTime ? Math.max(0, remainingHours - time.hours) : 0;
  const total = completedHours + remainingHours;
  const scale = Math.max(
    estimatedHours,
    total,
    showTime ? completedHours + time.hours : 0,
  );
  const bars = [
    ...(estimatedHours > 0
      ? [
          {
            label: 'Estimated',
            value: estimatedHours,
            parts: [{ look: LOOK.estimated, hours: estimatedHours }],
          },
        ]
      : []),
    {
      label: 'Completed + remaining',
      value: total,
      parts: [
        { look: LOOK.completed, hours: completedHours },
        { look: LOOK.remaining, hours: remainingHours - over },
        { look: LOOK.over, hours: over },
      ],
    },
    ...(showTime
      ? [
          {
            label: 'Completed + time left',
            value: completedHours + time.hours,
            parts: [
              { look: LOOK.completed, hours: completedHours },
              { look: LOOK.time, hours: time.hours },
            ],
          },
        ]
      : []),
  ];

  return (
    <section
      aria-labelledby="sprint-hours-heading"
      className="space-y-4 rounded-xl bg-card p-5"
    >
      <h2 id="sprint-hours-heading" className="text-lg font-bold">
        {isMe ? 'Your hours' : 'Hours'}
      </h2>

      {isMe && !time ? (
        <div role="status">
          <span className="sr-only">Working out your time left…</span>
          <Skeleton className="h-14 rounded-lg" />
        </div>
      ) : time ? (
        <Verdict summary={summary} time={time} />
      ) : null}

      {/* The figures name the colours, so the bars need no other legend. */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Figure look={LOOK.estimated} label="Original estimate" hours={estimatedHours} />
        <Figure look={LOOK.completed} label="Completed" hours={completedHours} />
        <Figure look={LOOK.remaining} label="Remaining" hours={remainingHours} />
        {showTime ? (
          <Figure look={LOOK.time} label="Your time left" hours={time.hours} />
        ) : null}
      </dl>

      {scale > 0 ? (
        <ul aria-label="Hours compared" className="space-y-3">
          {bars.map(({ label, value, parts }) => (
            <li key={label}>
              <p className="flex justify-between gap-3 text-sm">
                <span>{label}</span>
                <span className="font-bold tabular-nums">{hoursText(value)}</span>
              </p>
              <div aria-hidden className="mt-1 flex h-3.5 gap-0.5">
                {parts
                  .filter(({ hours }) => hours > 0)
                  .map(({ look, hours }) => (
                    <span
                      key={look}
                      className={cn('min-w-1 rounded-xs last:rounded-e-sm', look)}
                      style={{ width: `${(100 * hours) / scale}%` }}
                    />
                  ))}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="space-y-1.5 text-sm text-muted-foreground">
        <p>{estimateNote(estimatedHours, total)}</p>
        {showTime ? (
          <p>
            Your time left: {timeSum(time, hoursPerDay)}.
            {` ${hoursText(hoursPerDay)} a day is ${hoursSourceText(hoursSource)}.`}
            {time.daysOff > 0 ? ` ${days(time.daysOff)} off not counted.` : ''}{' '}
            <Link href="/settings" className="font-bold text-action underline">
              Change hours per day
            </Link>
          </p>
        ) : null}
        {unplannedCount > 0 ? (
          <p>
            {unplannedCount === 1
              ? '1 open item has no remaining hours, so it isn’t counted.'
              : `${unplannedCount} open items have no remaining hours, so they aren’t counted.`}
          </p>
        ) : null}
        {isMe && incomplete ? (
          <p>Days off or today’s logged hours could not be read, so check your time.</p>
        ) : null}
      </div>
    </section>
  );
}

function estimateNote(estimated: number, total: number): string {
  if (estimated === 0) return 'These tasks have no original estimate.';
  const difference = total - estimated;
  const heading = `Completed and remaining add up to ${hoursText(total)}`;
  if (Math.abs(difference) < 0.01) return `${heading}, as estimated.`;
  return `${heading}, ${hoursText(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than estimated.`;
}

/** "4 working days × 8 h + 5.5 h today". */
function timeSum(time: SprintTimeLeft, hoursPerDay: number): string {
  return [
    time.daysAfterToday > 0
      ? `${time.daysAfterToday} working day${time.daysAfterToday === 1 ? '' : 's'} × ${hoursText(hoursPerDay)}`
      : '',
    time.hoursToday > 0 ? `${hoursText(time.hoursToday)} today` : '',
  ]
    .filter(Boolean)
    .join(' + ')
    .replace(/^$/, 'none');
}

function Verdict({
  summary,
  time,
}: {
  summary: SprintWorkSummary;
  time: SprintTimeLeft;
}) {
  const { remainingHours, openCount } = summary;
  const spare = time.hours - remainingHours;
  const { Icon, tone, title, hint } = time.ended
    ? {
        Icon: Flag,
        tone: 'bg-secondary text-secondary-foreground',
        title: 'This sprint has ended',
        hint:
          openCount > 0
            ? `${openCount} item${openCount === 1 ? ' is' : 's are'} still open, with ${hoursText(remainingHours)} remaining.`
            : 'Everything in it is closed.',
      }
    : openCount === 0
      ? {
          Icon: CircleCheck,
          tone: 'bg-hours-soft text-hours-text',
          title: summary.closedCount > 0 ? 'All done' : 'Nothing planned yet',
          hint: `You have ${hoursText(time.hours)} free in this sprint.`,
        }
      : spare < 0
        ? {
            Icon: TriangleAlert,
            tone: 'bg-alert-soft text-alert-text',
            title: `${hoursText(-spare)} too much`,
            hint: 'Your remaining work is more than your time left. The red part doesn’t fit.',
          }
        : {
            Icon: CircleCheck,
            tone: 'bg-hours-soft text-hours-text',
            title: 'On track',
            hint:
              spare > 0
                ? `Your remaining work fits, with ${hoursText(spare)} to spare.`
                : 'Your remaining work just fits your time left.',
          };
  return (
    <div className={cn('flex items-start gap-3 rounded-lg px-4 py-3', tone)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="font-bold">{title}</p>
        <p className="text-sm">{hint}</p>
      </div>
    </div>
  );
}

function Figure({ look, label, hours }: { look: string; label: string; hours: number }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end">
      <dt className="flex items-center gap-1.5 text-[0.8125rem] leading-4.5 text-muted-foreground">
        <span aria-hidden className={cn('size-2.5 shrink-0 rounded-[3px]', look)} />
        {label}
      </dt>
      <dd className="text-2xl leading-8 font-extrabold tabular-nums">
        {hoursText(hours)}
      </dd>
    </div>
  );
}
