'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { toast } from 'sonner';

import { WEEKDAYS, workingDaysFor } from '@core/domain';
import { Button } from '@/components/ui/button';
import type { useTeamDays } from '@/features/settings/use-team-days';
import { useWorkDayChoices } from '@/hooks';
import { cn } from '@/lib/utils';

/** January 4, 2026 was a Sunday. */
const dayName = (index: number, weekday: 'short' | 'long') =>
  new Intl.DateTimeFormat(undefined, { weekday, timeZone: 'UTC' }).format(
    Date.UTC(2026, 0, 4 + index),
  );

/** The days that count as work: the team's in Azure DevOps, or my own. */
export function WorkingDays({ teamDays }: { teamDays: ReturnType<typeof useTeamDays> }) {
  const [choices, save] = useWorkDayChoices();
  const own = choices.workingDays !== null;
  const days = workingDaysFor(teamDays.workingDays, choices);
  const loading = !own && teamDays.weekLoading;

  function change(workingDays: string[] | null) {
    if (!save({ ...choices, workingDays }))
      toast.error('Could not save your working days on this device.');
  }

  return (
    <div role="group" aria-labelledby="working-days">
      <h3 id="working-days" className="font-semibold">
        Working days
      </h3>
      <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {WEEKDAYS.map((day, index) => {
          const on = days.includes(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={on}
              aria-label={dayName(index, 'long')}
              // One day has to stay, or there would be nothing to count.
              disabled={loading || (on && days.length === 1)}
              onClick={() =>
                change(
                  WEEKDAYS.filter((other) =>
                    other === day ? !on : days.includes(other),
                  ),
                )
              }
              className={cn(
                'flex h-11 items-center justify-center gap-1 rounded-full text-label transition-colors focus-visible:rounded-full',
                on
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground',
                loading && 'opacity-50',
              )}
            >
              {on ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : null}
              {dayName(index, 'short')}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-meta text-muted-foreground">
        {own
          ? 'Set by you.'
          : loading
            ? 'Looking up your team’s week…'
            : teamDays.workingDays?.length
              ? `From ${teamDays.team} in Azure DevOps.`
              : 'The default, as your team’s week could not be read.'}
      </p>
      {own ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3 h-11 w-full sm:w-auto"
          onClick={() => change(null)}
        >
          Use my team’s days
        </Button>
      ) : null}
      <p className="mt-2 text-meta text-muted-foreground">
        On leave? Set your{' '}
        <Link
          href="/sprint?view=progress&open=days-off"
          className="-my-3 inline-block py-3 font-semibold text-action underline"
        >
          days off this sprint
        </Link>
        .
      </p>
    </div>
  );
}
