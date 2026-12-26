'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

import {
  dayRangeKey,
  listDaysOff,
  type DayOff,
  type DayRange,
  type WorkDayChoices,
} from '@core/domain';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { useTeamDays } from '@/features/settings/use-team-days';
import { useWorkDayChoices } from '@/hooks';
import { cn } from '@/lib/utils';

const SOURCE: Record<DayOff['source'], string> = {
  mine: 'Yours, from Azure DevOps',
  team: 'Whole team, from Azure DevOps',
  device: 'Added by you',
};

/** Today where this person is, as "2026-12-18". */
function today(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** "Fri, Dec 18", or "Dec 18 – 21". */
function rangeText({ start, end }: DayRange): string {
  const one = start === end;
  return new Intl.DateTimeFormat(undefined, {
    weekday: one ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).formatRange(Date.parse(start), Date.parse(end));
}

/** Days off still to come: the sprint's in Azure DevOps, and ones added here. */
export function DaysOff({ teamDays }: { teamDays: ReturnType<typeof useTeamDays> }) {
  const [choices, save] = useWorkDayChoices();
  const [adding, setAdding] = useState(false);
  const from = today();
  const days = listDaysOff({
    mine: teamDays.mine,
    team: teamDays.teamDaysOff,
    choices,
    from,
  });

  function change(next: WorkDayChoices): boolean {
    const saved = save(next);
    if (!saved) toast.error('Could not save your days off on this device.');
    return saved;
  }

  function add(range: DayRange) {
    const key = dayRangeKey(range);
    const known = days.find((day) => day.key === key);
    const saved = change({
      ...choices,
      // Old ones aren't shown any more, so don't keep them for ever.
      added: known
        ? choices.added
        : [...choices.added.filter(({ end }) => end >= from), range],
      worked: choices.worked.filter((other) => other !== key),
    });
    if (saved) setAdding(false);
  }

  function remove(day: DayOff) {
    const added = choices.added.filter((range) => dayRangeKey(range) !== day.key);
    if (!change({ ...choices, added })) return;
    toast.success(`Removed ${rangeText(day)}`, {
      action: { label: 'Undo', onClick: () => change(choices) },
    });
  }

  function setWorking(day: DayOff) {
    change({
      ...choices,
      worked: day.working
        ? choices.worked.filter((key) => key !== day.key)
        : [...choices.worked, day.key],
    });
  }

  return (
    <div role="group" aria-labelledby="days-off">
      <h3 id="days-off" className="font-semibold">
        Days off
      </h3>
      {days.length > 0 ? (
        <ul className="mt-1 divide-y divide-border">
          {days.map((day) => (
            <li key={day.key} className="flex items-center justify-between gap-3 py-1.5">
              <div className="min-w-0">
                <p className={cn(day.working && 'text-muted-foreground line-through')}>
                  {rangeText(day)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {day.working ? 'You work then' : SOURCE[day.source]}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="-me-3 h-11 shrink-0 px-3 text-action"
                aria-label={`${actionText(day)}: ${rangeText(day)}`}
                onClick={() => (day.source === 'device' ? remove(day) : setWorking(day))}
              >
                {actionText(day)}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          {teamDays.daysOffLoading
            ? 'Looking up days off…'
            : teamDays.failed
              ? 'Could not read days off from Azure DevOps. You can still add your own.'
              : teamDays.sprintName
                ? `None still to come in ${teamDays.sprintName}.`
                : 'None still to come.'}
        </p>
      )}
      {adding ? (
        <AddDaysOff from={from} onAdd={add} onCancel={() => setAdding(false)} />
      ) : (
        <Button
          type="button"
          variant="outline"
          className="mt-3 h-11 w-full gap-2 sm:w-auto"
          onClick={() => setAdding(true)}
        >
          <Plus className="size-4" aria-hidden />
          Add days off
        </Button>
      )}
    </div>
  );
}

const actionText = (day: DayOff) =>
  day.source === 'device' ? 'Remove' : day.working ? 'Day off again' : 'I’ll work';

function AddDaysOff({
  from,
  onAdd,
  onCancel,
}: {
  from: string;
  onAdd: (range: DayRange) => void;
  onCancel: () => void;
}) {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const field = 'flex flex-col gap-2 text-sm font-semibold';
  return (
    <form
      aria-label="Add days off"
      className="mt-3 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (start) onAdd({ start, end: end || start });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={field}>
          <span>First day</span>
          <Input
            type="date"
            required
            autoFocus
            min={from}
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className="h-12 min-w-0 px-3"
          />
        </label>
        <label className={field}>
          <span>Last day, if longer</span>
          <Input
            type="date"
            min={start || from}
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className="h-12 min-w-0 px-3"
          />
        </label>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" className="h-11 flex-1" disabled={!start}>
          Add
        </Button>
      </div>
    </form>
  );
}
