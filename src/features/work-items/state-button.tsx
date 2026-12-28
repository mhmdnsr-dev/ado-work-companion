import { ChevronDown } from 'lucide-react';

import type { WorkItemStateCategory } from '@core/domain';
import { StateDot } from '@/features/work-items/state-dot';
import { STATE_TINT_CLASS } from '@/features/work-items/state-label';
import { cn } from '@/lib/utils';

/** An item's state as a button that opens Move to. */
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
        'flex h-control min-w-0 items-center gap-2 rounded-full ps-3 pe-2.5 text-label focus-visible:rounded-full',
        STATE_TINT_CLASS[category],
      )}
    >
      <StateDot category={category} state={state} />
      <span className="truncate">{state}</span>
      <ChevronDown className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
    </button>
  );
}
