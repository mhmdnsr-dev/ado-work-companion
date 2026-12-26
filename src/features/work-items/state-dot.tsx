import type { WorkItemStateCategory } from '@core/domain';
import { cn } from '@/lib/utils';

export const STATE_DOT_CLASS: Record<WorkItemStateCategory, string> = {
  proposed: 'bg-state-proposed',
  inProgress: 'bg-state-in-progress',
  resolved: 'bg-state-resolved',
  completed: 'bg-state-completed',
  removed: 'bg-state-removed',
};

/** How far along an item is, at a glance. Always next to the state's name. */
export function StateDot({
  category,
  className,
}: {
  category: WorkItemStateCategory;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full',
        STATE_DOT_CLASS[category],
        className,
      )}
    />
  );
}
