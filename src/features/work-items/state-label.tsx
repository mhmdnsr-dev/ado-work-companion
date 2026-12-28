import type { WorkItemStateCategory } from '@core/domain';
import { StateDot } from '@/features/work-items/state-dot';
import { cn } from '@/lib/utils';

export const STATE_TINT_CLASS: Record<WorkItemStateCategory, string> = {
  proposed: 'bg-state-proposed-soft',
  inProgress: 'bg-state-in-progress-soft',
  resolved: 'bg-state-resolved-soft',
  completed: 'bg-state-completed-soft',
  removed: 'bg-state-proposed-soft',
};

/** A state's name after its shape. */
export function StateLabel({
  state,
  category,
  className,
}: {
  state: string;
  category: WorkItemStateCategory;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1.5', className)}>
      <StateDot category={category} state={state} />
      <span className="truncate">{state}</span>
    </span>
  );
}
