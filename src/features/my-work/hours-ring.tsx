import { fieldNumber, remainingHours } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon } from '@/components/icons';
import { Ring } from '@/components/shared/ring';
import { Button } from '@/components/ui/button';
import { doneShare } from '@/features/work-items/hours-meter';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/**
 * Opens Log time. The number is the hours left and the ring the hours done; a
 * task without hours left to show keeps the clock.
 */
export function HoursRing({
  item,
  onLogTime,
}: {
  item: WorkItem;
  onLogTime: () => void;
}) {
  const left = remainingHours(item);
  const done = fieldNumber(item, 'Microsoft.VSTS.Scheduling.CompletedWork') ?? 0;
  const label = [
    'Log time',
    left == null ? noHoursText(item) : `${formatHours(left)} h left`,
    done > 0 ? `${formatHours(done)} h done` : null,
  ]
    .filter(Boolean)
    .join(', ');
  if (left == null)
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        onClick={onLogTime}
        className="bg-accent [--icon-cut:var(--accent)] hover:bg-accent/80"
      >
        <ClockIcon className="icon-time size-5.5" />
      </Button>
    );
  // Quarters of a hundred hours wouldn't fit, and nobody plans that finely.
  const text = formatHours(left >= 100 ? Math.round(left) : left);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onLogTime}
      className="relative grid size-control shrink-0 place-items-center rounded-full transition-colors hover:bg-accent focus-visible:rounded-full"
    >
      <Ring
        share={(doneShare(item) ?? 0) / 100}
        thickness={3}
        className="absolute inset-0 size-full"
      />
      <span
        className={cn(
          'relative tabular-nums',
          text.length > 4 ? 'bar-text' : 'app-bar-text text-label',
        )}
      >
        {text}
      </span>
    </button>
  );
}
