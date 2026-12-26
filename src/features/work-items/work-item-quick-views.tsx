'use client';

import type { WorkItemFiltersState, WorkItemScope } from '@core/domain';
import { cn } from '@/lib/utils';

export interface WorkItemPivot {
  id: string;
  label: string;
  scope: WorkItemScope;
  /** `''` means anyone. */
  assignedTo: string;
}

export function WorkItemQuickViews({
  pivots,
  filters,
  onSelect,
}: {
  pivots: WorkItemPivot[];
  filters: Pick<WorkItemFiltersState, 'scope' | 'assignedTo'>;
  onSelect: (patch: Pick<WorkItemFiltersState, 'scope' | 'assignedTo'>) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Quick views"
      className="-mx-3.5 flex scrollbar-none gap-1.5 overflow-x-auto px-3.5 md:mx-0 md:px-0"
    >
      {pivots.map((view) => {
        const active =
          filters.scope === view.scope &&
          (view.scope !== 'all' || filters.assignedTo === view.assignedTo);
        return (
          <button
            key={view.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect({ scope: view.scope, assignedTo: view.assignedTo })}
            className={cn(
              'flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:rounded-full',
              active
                ? 'bg-story text-story-foreground'
                : 'text-foreground hover:bg-secondary',
            )}
          >
            {view.label}
          </button>
        );
      })}
    </div>
  );
}
