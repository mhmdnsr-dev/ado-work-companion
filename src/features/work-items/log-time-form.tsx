'use client';

import { useState } from 'react';
import { Info, Loader2, Minus, Plus } from 'lucide-react';

import {
  MAX_LOG_HOURS,
  fieldNumber,
  fieldString,
  parseHoursInput,
  planLogWork,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTypeStates } from '@/features/work-items/use-type-states';
import { useWorkItemUpdate } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

const STEP = 0.5;

/** Step or type the hours, see the effect, save once. */
export function LogTimeForm({
  item,
  project,
  onUpdated,
  onSaved,
  compact = false,
}: {
  item: WorkItem;
  project: string;
  onUpdated: () => Promise<void>;
  /** After a successful save. */
  onSaved?: () => void;
  /** One row on the task screen, growing only when there's more to say or ask. */
  compact?: boolean;
}) {
  const [draft, setDraft] = useState('1');
  const [leftDraft, setLeftDraft] = useState('');
  const statesQuery = useTypeStates(project, fieldString(item, 'System.WorkItemType'));
  const { pending, logWork } = useWorkItemUpdate({
    item,
    project,
    states: statesQuery.data?.data ?? [],
    onUpdated,
  });

  const input = parseHoursInput(draft);
  const amount = input.kind === 'valid' ? input.hours : 0;
  const left = leftDraft.trim().replace(',', '.');
  const leftValid = left === '' || /^\d+(\.\d+)?$/.test(left);
  const plan =
    amount > 0
      ? planLogWork(item, amount, left && leftValid ? Number(left) : undefined)
      : null;
  const estimated = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork') != null;
  const canLog = plan != null && (!plan.clearsRemaining || leftValid);

  function step(delta: number) {
    setDraft(formatHours(Math.min(MAX_LOG_HOURS, Math.max(STEP, amount + delta))));
  }

  const stepClass =
    'shrink-0 rounded-full bg-accent text-action hover:bg-accent/80 disabled:opacity-40';

  const less = (
    <Button
      type="button"
      variant="ghost"
      className={cn(stepClass, compact ? 'size-11' : 'size-14')}
      aria-label="Half an hour less"
      disabled={amount <= STEP}
      onClick={() => step(-STEP)}
    >
      <Minus className="size-6" strokeWidth={2.5} />
    </Button>
  );
  const more = (
    <Button
      type="button"
      variant="ghost"
      className={cn(stepClass, compact ? 'size-11' : 'size-14')}
      aria-label="Half an hour more"
      disabled={amount >= MAX_LOG_HOURS}
      onClick={() => step(STEP)}
    >
      <Plus className="size-6" strokeWidth={2.5} />
    </Button>
  );
  const hoursInput = (
    <input
      inputMode="decimal"
      autoComplete="off"
      aria-label="Hours to log"
      aria-invalid={input.kind === 'invalid'}
      aria-describedby="log-time-effect"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => event.target.select()}
      className={cn(
        'w-full min-w-0 rounded-lg bg-transparent text-center font-extrabold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring',
        compact ? 'h-11 flex-1 text-heading' : 'text-display',
      )}
    />
  );
  const effect =
    input.kind === 'invalid' ? (
      <span className="font-semibold text-destructive">{input.message}</span>
    ) : plan && (estimated || plan.remaining > 0) ? (
      `hours, then ${formatHours(plan.remaining)} left`
    ) : (
      'hours'
    );
  const overRun = plan != null && estimated && plan.overRemaining > 0;
  const extras =
    overRun || plan?.clearsRemaining ? (
      <>
        {/* Over-runs are allowed: estimates are guesses. Say so, don't block. */}
        {overRun ? (
          <p className="flex items-start gap-2 text-meta text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {formatHours(plan.overRemaining)}h more than what was left. That’s fine.
          </p>
        ) : null}

        {plan?.clearsRemaining ? (
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="log-time-left" className="min-w-0 text-meta">
              <span className="block font-semibold">Still some work left?</span>
              <span className="block text-muted-foreground">Hours to go, optional</span>
            </label>
            <Input
              id="log-time-left"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={leftDraft}
              aria-invalid={!leftValid}
              onChange={(event) => setLeftDraft(event.target.value)}
              className="h-12 w-24 shrink-0 text-center text-heading tabular-nums"
            />
          </div>
        ) : null}
      </>
    ) : null;
  const submit = (
    <Button
      type="submit"
      className={cn(
        'font-semibold',
        compact ? 'h-11 flex-1 px-4' : 'h-13 w-full text-body',
      )}
      disabled={!canLog || pending != null}
    >
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      {plan ? `Log ${formatHours(amount)} hour${amount === 1 ? '' : 's'}` : 'Log time'}
    </Button>
  );

  return (
    <form
      aria-label="Log time"
      className={cn(
        compact
          ? 'flex flex-col gap-2 rounded-[1.75rem] bg-card p-1.5 text-foreground'
          : 'space-y-4',
      )}
      onSubmit={(event) => {
        event.preventDefault();
        if (!plan || !canLog || pending) return;
        void logWork(plan, amount).then((saved) => {
          if (!saved) return;
          setDraft('1');
          setLeftDraft('');
          onSaved?.();
        });
      }}
    >
      {compact ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex min-w-36 flex-1 items-center">
              {less}
              {hoursInput}
              {more}
            </div>
            {submit}
          </div>
          <p
            id="log-time-effect"
            aria-live="polite"
            className={cn('px-3 pb-1 text-meta', input.kind !== 'invalid' && 'sr-only')}
          >
            {effect}
          </p>
          {extras ? <div className="space-y-2 px-3 pb-2">{extras}</div> : null}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            {less}
            <div className="min-w-0 flex-1 text-center">
              {hoursInput}
              <p
                id="log-time-effect"
                aria-live="polite"
                className="min-h-5 text-meta text-muted-foreground"
              >
                {effect}
              </p>
            </div>
            {more}
          </div>
          {extras}
          {submit}
        </>
      )}
    </form>
  );
}
