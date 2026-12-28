import { fieldNumber, remainingHours } from '@core/domain';
import type { WorkItem } from '@core/types';
import { cn } from '@/lib/utils';

/** Percent of the hours that are done, or null when a bar would mislead. */
export function doneShare(item: WorkItem): number | null {
  const done = fieldNumber(item, 'Microsoft.VSTS.Scheduling.CompletedWork') ?? 0;
  const left = remainingHours(item);
  return done <= 0 || left == null ? null : (100 * done) / (done + left);
}

/**
 * Hours done against hours done plus hours left. Hidden until something is
 * logged, and without an estimate of what's left: a full bar would look finished. Decorative, because the hours are written
 * beside it.
 */
export function HoursMeter({ item, className }: { item: WorkItem; className?: string }) {
  const share = doneShare(item);
  if (share === null) return null;
  return (
    <div
      aria-hidden
      data-slot="hours-meter"
      className={cn('h-2 overflow-hidden rounded-full', 'bg-track', className)}
    >
      <div
        className="h-full rounded-full bg-hours transition-[width] duration-slow ease-emphasized"
        style={{ width: `${share}%` }}
      />
    </div>
  );
}
