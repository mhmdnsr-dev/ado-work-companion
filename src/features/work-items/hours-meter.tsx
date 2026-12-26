import { fieldNumber } from '@core/domain';
import type { WorkItem } from '@core/types';
import { cn } from '@/lib/utils';

/**
 * Hours done against hours done plus hours left. Hidden until something is
 * logged, and without an estimate of what's left: a full bar would look finished. Decorative, because the hours are written
 * beside it.
 */
export function HoursMeter({
  item,
  onPrimary = false,
  className,
}: {
  item: WorkItem;
  /** On a blue fill instead of a card. */
  onPrimary?: boolean;
  className?: string;
}) {
  const done = fieldNumber(item, 'Microsoft.VSTS.Scheduling.CompletedWork') ?? 0;
  const left = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  if (done <= 0 || left == null) return null;
  return (
    <div
      aria-hidden
      data-slot="hours-meter"
      className={cn(
        'h-2 overflow-hidden rounded-full',
        onPrimary ? 'bg-primary-foreground/25' : 'bg-track',
        className,
      )}
    >
      <div
        className={cn('h-full rounded-full', onPrimary ? 'bg-hours-bright' : 'bg-hours')}
        style={{ width: `${(100 * done) / (done + left)}%` }}
      />
    </div>
  );
}
