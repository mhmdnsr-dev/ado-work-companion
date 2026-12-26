import { List, ListTree, RefreshCw, SquareMinus, SquarePlus } from 'lucide-react';

import type { WorkItemFiltersState } from '@core/domain';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type DisplayMode = WorkItemFiltersState['displayMode'];

/** The result count, list or tree, and refresh. */
export function ResultsToolbar({
  recent,
  status,
  displayMode,
  onDisplayMode,
  allCollapsed,
  onToggleAll,
  refreshing,
  onRefresh,
}: {
  /** Showing what I viewed or changed lately instead of a search. */
  recent: boolean;
  status: string;
  displayMode: DisplayMode;
  onDisplayMode: (mode: DisplayMode) => void;
  /** Null when there is nothing to collapse. */
  allCollapsed: boolean | null;
  onToggleAll: () => void;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-2 px-1.5">
      <div className="min-w-0">
        {recent ? <h2 className="text-lg font-bold">Recent activity</h2> : null}
        <p
          role="status"
          className={cn('text-sm text-muted-foreground', recent && 'sr-only')}
        >
          {status}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {allCollapsed !== null ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 text-muted-foreground"
            aria-label={allCollapsed ? 'Expand all' : 'Collapse all'}
            onClick={onToggleAll}
          >
            {allCollapsed ? (
              <SquarePlus className="size-5" />
            ) : (
              <SquareMinus className="size-5" />
            )}
          </Button>
        ) : null}
        <div
          role="group"
          aria-label="Display"
          className="flex rounded-full bg-secondary p-0.5"
        >
          {(
            [
              { mode: 'list', label: 'List', Icon: List },
              { mode: 'hierarchy', label: 'Tree', Icon: ListTree },
            ] as const
          ).map(({ mode, label, Icon }) => (
            <button
              key={mode}
              type="button"
              aria-label={label}
              aria-pressed={displayMode === mode}
              onClick={() => onDisplayMode(mode)}
              className={cn(
                'grid size-11 place-items-center rounded-full text-muted-foreground transition-colors focus-visible:rounded-full',
                displayMode === mode && 'bg-card text-foreground',
              )}
            >
              <Icon className="size-4.5" aria-hidden />
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground"
          aria-label="Refresh"
          disabled={refreshing}
          onClick={onRefresh}
        >
          <RefreshCw
            className={cn('size-4.5', refreshing && 'animate-spin')}
            aria-hidden
          />
        </Button>
      </div>
    </div>
  );
}
