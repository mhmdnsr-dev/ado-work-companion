import { Play, Square, Timer } from 'lucide-react';

import { formatElapsed, timerHours, type TaskTimer } from '@core/domain';
import { Button } from '@/components/ui/button';
import { useElapsed } from '@/features/timer/use-task-timers';
import { formatHours } from '@/features/work-items/work-item-visuals';

/** Takes the place of the hours while the timer runs. */
export function RunningTimer({
  timer,
  onStop,
}: {
  timer: TaskTimer;
  onStop: () => void;
}) {
  const time = formatElapsed(useElapsed(timer));
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1">
      <Timer className="size-6 shrink-0" aria-hidden />
      <p className="min-w-0">
        <span className="block text-title tabular-nums">{time}</span>
        <span className="block text-meta">Timer running</span>
      </p>
      <Button type="button" size="md" className="ms-auto px-5" onClick={onStop}>
        <Square className="size-4 fill-current" aria-hidden />
        Stop timer
      </Button>
    </div>
  );
}

const LINK =
  'flex min-h-control items-center gap-2 text-label underline-offset-4 hover:underline';

export function StartTimer({ onStart }: { onStart: () => void }) {
  return (
    <button type="button" className={LINK} onClick={onStart}>
      <Play className="size-4 fill-current" aria-hidden />
      Start timer
    </button>
  );
}

/** Where the hours above came from, and the two ways out. */
export function StoppedTimer({
  timer,
  onContinue,
  onDiscard,
}: {
  timer: TaskTimer;
  onContinue: () => void;
  onDiscard: () => void;
}) {
  const hours = timerHours(timer.banked);
  const time = formatElapsed(timer.banked);
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <p role="status" className="basis-full text-meta">
        {hours === null
          ? `The timer ran for ${time}. Type the hours you worked.`
          : `Timer: ${time}, rounded to ${formatHours(hours)} h`}
      </p>
      <button type="button" className={LINK} onClick={onContinue}>
        <Play className="size-4 fill-current" aria-hidden />
        Continue
      </button>
      <button type="button" className={LINK} onClick={onDiscard}>
        Discard
      </button>
    </div>
  );
}
