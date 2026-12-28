import { SlidersHorizontal, X } from 'lucide-react';

import { SearchIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SearchBox({
  typed,
  setTyped,
  applySearch,
  filterCount,
  onOpenFilters,
}: {
  typed: string;
  /** Searches after a short pause. */
  setTyped: (text: string) => void;
  /** Searches right away. */
  applySearch: (text: string) => void;
  filterCount: number;
  onOpenFilters: () => void;
}) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        applySearch(typed);
        // Dismiss the phone keyboard so the results are visible.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }}
    >
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          dir="auto"
          enterKeyHint="search"
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-label="Search work items"
          placeholder="Title or ID"
          className="h-control-field rounded-full border-transparent bg-card ps-11.5 pe-14 text-body not-placeholder-shown:pe-24 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute inset-y-0 right-1 flex items-center">
          {typed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground"
              aria-label="Clear search"
              onClick={() => applySearch('')}
            >
              <X className="size-4" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative"
            onClick={onOpenFilters}
            aria-label={
              filterCount > 0 ? `Open filters, ${filterCount} active` : 'Open filters'
            }
          >
            <SlidersHorizontal className="size-5" aria-hidden />
            {filterCount > 0 ? (
              <span
                aria-hidden
                className="absolute top-0 right-0 grid size-5 place-items-center rounded-full bg-primary text-micro text-primary-foreground tabular-nums"
              >
                {filterCount}
              </span>
            ) : null}
          </Button>
        </div>
      </div>
    </form>
  );
}
