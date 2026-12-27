'use client';

import { useState } from 'react';
import { Info, Loader2 } from 'lucide-react';

import { fieldNumber, fieldString, parseHoursInput, planLogWork } from '@core/domain';
import type { WorkItem } from '@core/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HoursSlider } from '@/features/work-items/hours-slider';
import { useTypeStates } from '@/features/work-items/use-type-states';
import { useWorkItemUpdate } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';

/** Drag or type the hours, see the effect, save once. */
export function LogTimeForm({
  item,
  project,
  onUpdated,
  onSaved,
}: {
  item: WorkItem;
  project: string;
  onUpdated: () => Promise<void>;
  /** After a successful save. */
  onSaved?: () => void;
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

  const effect =
    input.kind === 'invalid' ? (
      <span className="font-semibold text-destructive">{input.message}</span>
    ) : plan && (estimated || plan.remaining > 0) ? (
      `leaves ${formatHours(plan.remaining)} h`
    ) : null;
  const overRun = plan != null && estimated && plan.overRemaining > 0;
  const extras =
    overRun || plan?.clearsRemaining ? (
      <>
        {/* Over-runs are allowed: estimates are guesses. Say so, don't block. */}
        {overRun ? (
          <p className="flex items-start gap-2 text-meta">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {formatHours(plan.overRemaining)}h more than what was left. That’s fine.
          </p>
        ) : null}

        {plan?.clearsRemaining ? (
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="log-time-left" className="min-w-0 text-meta">
              <span className="block font-semibold">Still some work left?</span>
              <span className="block">Hours to go, optional</span>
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

  return (
    <form
      aria-label="Log time"
      className="space-y-2"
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label className="flex items-baseline gap-1 text-heading">
          <input
            inputMode="decimal"
            autoComplete="off"
            // Narrow where browsers can't size the field to its text.
            size={Math.max(1, draft.length)}
            aria-label="Hours to log"
            aria-invalid={input.kind === 'invalid'}
            aria-describedby="log-time-effect"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={(event) => event.target.select()}
            className="field-sizing-content max-w-32 min-w-6 rounded-md bg-transparent text-display tabular-nums underline decoration-current/40 decoration-2 underline-offset-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          h
        </label>
        <p id="log-time-effect" aria-live="polite" className="min-w-0 text-meta">
          {effect}
        </p>
        <Button
          type="submit"
          className="ms-auto h-12 px-5"
          disabled={!canLog || pending != null}
        >
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          {plan
            ? `Log ${formatHours(amount)} hour${amount === 1 ? '' : 's'}`
            : 'Log time'}
        </Button>
      </div>
      <HoursSlider hours={amount} onChange={(hours) => setDraft(formatHours(hours))} />
      {extras}
    </form>
  );
}
