'use client';

import { Play } from 'lucide-react';

import type { TaskTimer } from '@core/domain';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Round, on the pale blue of a second action. */
export const SOFT_BUTTON =
  'bg-accent [--icon-cut:var(--accent)] hover:bg-accent/80 hover:text-foreground';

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
