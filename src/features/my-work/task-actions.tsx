'use client';

import { ChevronDown, Play } from 'lucide-react';

import type { TaskTimer, WorkItemStateCategory } from '@core/domain';
import { Button } from '@/components/ui/button';
import { StateDot } from '@/features/work-items/state-dot';
import { STATE_TINT_CLASS } from '@/features/work-items/state-label';
import { cn } from '@/lib/utils';

/** Round, on the pale blue of a second action. */
export const SOFT_BUTTON =
  'bg-accent [--icon-cut:var(--accent)] hover:bg-accent/80 hover:text-foreground';

/** The state of a task I'm on. Opens Move to. */
export function StateButton({
  state,
  category,
  onClick,
}: {
  state: string;
  category: WorkItemStateCategory;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`State: ${state}. Change`}
      className={cn(
        'flex h-control min-w-0 items-center gap-2 rounded-full ps-3.5 pe-3 text-label focus-visible:rounded-full',
        STATE_TINT_CLASS[category],
      )}
    >
      <StateDot category={category} />
      <span className="truncate">{state}</span>
      <ChevronDown className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
    </button>
  );
}

export function StartTimerButton({
  timer,
  onStart,
  className,
}: {
  /** One that stopped goes on from its time. */
  timer: TaskTimer | null | undefined;
  onStart: () => void;
  className?: string;
}) {
  const label = timer ? 'Continue timer' : 'Start timer';
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onStart}
      aria-label={label}
      title={label}
      className={cn(SOFT_BUTTON, className)}
    >
      <Play className="icon-time size-4.5 fill-current" aria-hidden />
    </Button>
  );
}
