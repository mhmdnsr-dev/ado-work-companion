'use client';

import { useState } from 'react';
import { Loader2, PencilLine, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import {
  buildWorkItemStateLookup,
  remainingHours,
  fieldString,
  parseHoursInput,
  planLogWork,
  timerHours,
  workItemStateCategory,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RunningTimer, StartTimer, StoppedTimer } from '@/features/timer/timer-controls';
import { useTaskTimers } from '@/features/timer/use-task-timers';
import { HoursSlider, SLIDER_MAX } from '@/features/work-items/hours-slider';
import { useTypeStates } from '@/features/work-items/use-type-states';
import { useWorkItemUpdate } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';

/** Drag or type the hours, or time them. See the effect, save once. */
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
  const timers = useTaskTimers();
  const timer = timers.timerOf(item.id!);
  const running = timer != null && timer.startedAt !== null;
  // Null until the person chooses: the timer's hours, else 1.
  const [chosen, setDraft] = useState<string | null>(null);
  const timed = timer ? timerHours(timer.banked) : 1;
  const draft = chosen ?? (timed === null ? '' : formatHours(timed));
  const [leftDraft, setLeftDraft] = useState('');
  const type = fieldString(item, 'System.WorkItemType');
  const statesQuery = useTypeStates(project, type);
  const states = statesQuery.data?.data ?? [];
  const { pending, logWork } = useWorkItemUpdate({
    item,
    project,
    states,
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
  const estimated = remainingHours(item) != null;
  const canLog = plan != null && (!plan.clearsRemaining || leftValid);

  const over = plan?.over ?? 0;
  const closed =
    workItemStateCategory(item, buildWorkItemStateLookup([{ name: type, states }])) ===
    'completed';
  // Closed work has none left, and Azure DevOps would empty it again.
  const asksLeft = plan?.clearsRemaining && !closed;
  const effect =
    input.kind === 'invalid' ? (
      <span className="font-semibold text-destructive">{input.message}</span>
    ) : plan && asksLeft && left && leftValid ? (
      `leaves ${formatHours(plan.remaining)} h`
    ) : over > 0 ? (
      <span className="font-semibold">{formatHours(over)} h over</span>
    ) : plan && (estimated || plan.remaining > 0) ? (
      `leaves ${formatHours(plan.remaining)} h`
    ) : null;
  // Going over is allowed, because estimates are guesses. Say so, don't block.
  const warning = !plan
    ? null
    : over > 0 || closed
      ? {
          title: closed
            ? `This task is ${fieldString(item, 'System.State')}`
            : plan.remainingBefore === 0
              ? 'No hours left on this task'
              : `Only ${formatHours(plan.remainingBefore)} h left on this task`,
          text:
            plan.overEstimate > 0
              ? `You can still log this. It makes ${formatHours(plan.completed)} h of the ${formatHours(plan.originalEstimate!)} h estimated.`
              : closed
                ? 'You can still log time on it.'
                : `You can still log this. It goes ${formatHours(over)} h over.`,
        }
      : null;
  const extras =
    warning || asksLeft || amount === SLIDER_MAX ? (
      <>
        {amount === SLIDER_MAX ? (
          <p className="text-meta">More than {SLIDER_MAX} hours? Type them in the box.</p>
        ) : null}
        {warning ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg bg-warning-soft px-3.5 py-3 text-foreground"
          >
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
            <div className="min-w-0">
              <p className="text-item">{warning.title}</p>
              <p className="text-meta">{warning.text}</p>
            </div>
          </div>
        ) : null}

        {asksLeft ? (
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="log-time-left" className="min-w-0 text-meta">
              <span className="block font-semibold">Hours left after logging</span>
              <span className="block">Empty means 0 h left</span>
            </label>
            <div className="flex shrink-0 items-center gap-2 text-heading">
              <Input
                id="log-time-left"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={leftDraft}
                aria-invalid={!leftValid}
                onChange={(event) => setLeftDraft(event.target.value)}
                className="h-control-md w-24 text-center text-heading tabular-nums"
              />
              h
            </div>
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
        if (!plan || !canLog || pending || running) return;
        let logged: ReturnType<typeof timers.takeStopped> = null;
        void logWork(plan, amount, () => {
          if (logged) timers.restore(logged);
        }).then((saved) => {
          if (!saved) return;
          logged = timers.takeStopped(item.id!);
          setDraft(null);
          setLeftDraft('');
          onSaved?.();
        });
      }}
    >
      {running ? (
        <RunningTimer
          timer={timer}
          onStop={() => {
            timers.stop(item.id!);
            setDraft(null);
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <label className="flex h-14 cursor-text items-center gap-2 rounded-xl border-2 border-input bg-card px-4 text-heading text-foreground transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive">
              <PencilLine className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <input
                inputMode="decimal"
                autoComplete="off"
                // Narrow where browsers can't size the field to its text.
                size={Math.max(1, draft.length)}
                aria-label="Hours to log"
                placeholder="0"
                aria-invalid={input.kind === 'invalid'}
                aria-describedby="log-time-effect"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onFocus={(event) => event.target.select()}
                className="field-sizing-content h-control-md max-w-24 min-w-[1ch] bg-transparent text-title tabular-nums outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              h
            </label>
            <p
              id="log-time-effect"
              aria-live="polite"
              className="min-w-0 flex-1 basis-12 text-meta"
            >
              {effect}
            </p>
            <Button
              type="submit"
              size="md"
              className="ms-auto px-5"
              aria-label={
                plan
                  ? `Log ${formatHours(amount)} hour${amount === 1 ? '' : 's'}`
                  : undefined
              }
              disabled={!canLog || pending != null}
            >
              {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
              {plan ? `Log ${formatHours(amount)} h` : 'Log time'}
            </Button>
          </div>
          <HoursSlider
            hours={amount}
            onChange={(hours) => setDraft(formatHours(hours))}
          />
          {extras}
          {timer ? (
            <StoppedTimer
              timer={timer}
              onContinue={() => timers.start(item.id!)}
              onDiscard={() => {
                timers.remove(item.id!);
                setDraft(null);
                toast('Timer discarded', {
                  action: { label: 'Undo', onClick: () => timers.restore(timer) },
                });
              }}
            />
          ) : closed ? null : (
            <StartTimer onStart={() => timers.start(item.id!)} />
          )}
        </>
      )}
    </form>
  );
}
