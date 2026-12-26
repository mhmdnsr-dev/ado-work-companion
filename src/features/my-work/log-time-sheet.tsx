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
import { ActionSheet } from '@/features/my-work/action-sheet';
import { useTypeStates } from '@/features/work-items/use-type-states';
import { useWorkItemUpdate } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';

const STEP = 0.5;

/** Log hours on one item: step or type the amount, see the effect, save once. */
export function LogTimeSheet({
  item,
  project,
  onUpdated,
  onClose,
}: {
  item: WorkItem;
  project: string;
  onUpdated: () => Promise<void>;
  onClose: () => void;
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
    'size-14 rounded-full bg-accent text-action hover:bg-accent/80 disabled:opacity-40';

  return (
    <ActionSheet
      title="Log time"
      subject={fieldString(item, 'System.Title')}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!plan || !canLog || pending) return;
          void logWork(plan, amount).then((saved) => {
            if (saved) onClose();
          });
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            className={stepClass}
            aria-label="Half an hour less"
            disabled={amount <= STEP}
            onClick={() => step(-STEP)}
          >
            <Minus className="size-6" strokeWidth={2.5} />
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <input
              inputMode="decimal"
              autoComplete="off"
              aria-label="Hours to log"
              aria-invalid={input.kind === 'invalid'}
              aria-describedby="log-time-effect"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onFocus={(event) => event.target.select()}
              className="w-full rounded-lg bg-transparent text-center text-5xl leading-14 font-extrabold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p
              id="log-time-effect"
              aria-live="polite"
              className="min-h-5 text-sm text-muted-foreground"
            >
              {input.kind === 'invalid' ? (
                <span className="font-semibold text-destructive">{input.message}</span>
              ) : plan && (estimated || plan.remaining > 0) ? (
                `hours, then ${formatHours(plan.remaining)} left`
              ) : (
                'hours'
              )}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            className={stepClass}
            aria-label="Half an hour more"
            disabled={amount >= MAX_LOG_HOURS}
            onClick={() => step(STEP)}
          >
            <Plus className="size-6" strokeWidth={2.5} />
          </Button>
        </div>

        {/* Over-runs are allowed: estimates are guesses. Say so, don't block. */}
        {plan && estimated && plan.overRemaining > 0 ? (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {formatHours(plan.overRemaining)}h more than what was left. That’s fine.
          </p>
        ) : null}

        {plan?.clearsRemaining ? (
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="log-time-left" className="min-w-0 text-sm">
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
              className="h-12 w-24 shrink-0 text-center text-lg font-bold tabular-nums md:text-lg"
            />
          </div>
        ) : null}

        <Button
          type="submit"
          className="h-13 w-full text-base font-bold"
          disabled={!canLog || pending != null}
        >
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          {plan
            ? `Log ${formatHours(amount)} hour${amount === 1 ? '' : 's'}`
            : 'Log time'}
        </Button>
      </form>
    </ActionSheet>
  );
}
