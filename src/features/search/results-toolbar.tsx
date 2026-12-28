import {
  Ellipsis,
  List,
  ListTree,
  RefreshCw,
  SquareMinus,
  SquarePlus,
} from 'lucide-react';

import type { ReactNode } from 'react';

import type { WorkItemFiltersState } from '@core/domain';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

type DisplayMode = WorkItemFiltersState['displayMode'];

const MODES = [
  { mode: 'list', label: 'List', Icon: List },
  { mode: 'hierarchy', label: 'Tree', Icon: ListTree },
] as const;

const menuItem = 'min-h-control-md gap-3 text-item';

/** The result count, list or tree, and refresh: in one menu on phones. */
export function ResultsToolbar({
  recent,
  status,
  displayMode,
  onDisplayMode,
  allCollapsed,
  onToggleAll,
  refreshing,
  onRefresh,
  select,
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
  /** The Select button, where the rows can be ticked. */
  select: ReactNode;
}) {
  return (
    <div className="flex min-h-control flex-wrap items-center justify-between gap-x-2 px-1.5">
      <div className="me-auto min-w-[min(100%,--spacing(30))] flex-1">
        {recent ? (
          <h2 id="results-heading" tabIndex={-1} className="text-heading outline-none">
            Recent activity
          </h2>
        ) : null}
        <p
          role="status"
          className={cn('text-meta text-muted-foreground', recent && 'sr-only')}
        >
          {status}
        </p>
      </div>
      {select}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="List options"
          >
            <Ellipsis className="size-5.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuRadioGroup
            value={displayMode}
            onValueChange={(mode) => onDisplayMode(mode as DisplayMode)}
          >
            {MODES.map(({ mode, label, Icon }) => (
              <DropdownMenuRadioItem key={mode} value={mode} className={menuItem}>
                <Icon aria-hidden />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          {allCollapsed !== null ? (
            <DropdownMenuItem className={menuItem} onSelect={onToggleAll}>
              {allCollapsed ? <SquarePlus aria-hidden /> : <SquareMinus aria-hidden />}
              {allCollapsed ? 'Expand all' : 'Collapse all'}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            className={menuItem}
            disabled={refreshing}
            onSelect={onRefresh}
          >
            <RefreshCw aria-hidden />
            Refresh
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="hidden shrink-0 items-center gap-1 md:flex">
        {allCollapsed !== null ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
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
          className="flex flex-wrap rounded-bar bg-track p-0.5 dark:bg-card"
        >
          {MODES.map(({ mode, label, Icon }) => (
            <button
              key={mode}
              type="button"
              aria-label={label}
              aria-pressed={displayMode === mode}
              onClick={() => onDisplayMode(mode)}
              className={cn(
                'grid size-control place-items-center rounded-full text-muted-foreground transition-colors focus-visible:rounded-full',
                displayMode === mode && 'bg-card text-foreground dark:bg-track',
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
          className="text-muted-foreground"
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
