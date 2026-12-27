'use client';

import { useRef, useState } from 'react';
import { CalendarOff } from 'lucide-react';
import { toast } from 'sonner';

import { dayRangeKey, type DayRange } from '@core/domain';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWorkDayChoices } from '@/hooks';

/** Today where this person is, as "2026-12-18". */
function today(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** "Fri, Dec 18", or "Dec 18 – 21". */
function rangeText({ start, end }: DayRange): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: start === end ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).formatRange(Date.parse(start), Date.parse(end));
}

/** Leave that Azure DevOps doesn't know about. Kept on this device. */
export function MyDaysOff() {
  const [choices, save] = useWorkDayChoices();
  const [adding, setAdding] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const from = today();
  const days = choices.added
    .filter(({ end }) => end >= from)
    .sort((a, b) => a.start.localeCompare(b.start));

  function change(added: DayRange[]): boolean {
    const saved = save({ ...choices, added });
    if (!saved) toast.error('Could not save your days off on this device.');
    return saved;
  }

  function close() {
    setAdding(false);
    requestAnimationFrame(() => opener.current?.focus());
  }

  function add(range: DayRange) {
    const others = days.filter((day) => dayRangeKey(day) !== dayRangeKey(range));
    // Past ones aren't in `days`, so they go here.
    if (change([...others, range])) close();
  }

  function remove(range: DayRange) {
    const before = choices.added;
    if (!change(days.filter((day) => day !== range))) return;
    toast.success(`Removed ${rangeText(range)}`, {
      action: { label: 'Undo', onClick: () => change(before) },
    });
  }

  return (
    <div>
      {days.length > 0 ? (
        <ul aria-label="Your days off" className="divide-y divide-border">
          {days.map((day) => (
            <li
              key={dayRangeKey(day)}
              className="flex items-center justify-between gap-3"
            >
              <span className="min-w-0 text-body">Off {rangeText(day)}</span>
              <Button
                type="button"
                variant="ghost"
                className="-me-3 h-11 shrink-0 px-3 text-action"
                aria-label={`Remove: ${rangeText(day)}`}
                onClick={() => remove(day)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {adding ? (
        <DaysOffForm from={from} onAdd={add} onCancel={close} />
      ) : (
        <Button
          ref={opener}
          type="button"
          variant="ghost"
          className="-ms-3 h-11 gap-2 px-3 text-action"
          onClick={() => setAdding(true)}
        >
          <CalendarOff className="size-4" aria-hidden />
          I’m off on…
        </Button>
      )}
    </div>
  );
}

function DaysOffForm({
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
  const field = 'flex flex-col gap-2 text-label';
  return (
    <form
      aria-label="Add days off"
      className="space-y-3 py-2"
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
      <p className="text-meta text-muted-foreground">
        Stays on this device. Your team doesn’t see it.
      </p>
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
