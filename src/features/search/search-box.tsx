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
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        applySearch(typed);
        // Dismiss the phone keyboard so the results are visible.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }}
    >
      <div className="relative min-w-0 flex-1">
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
          className="h-12.5 ps-11.5 pe-12 text-base md:text-base [&::-webkit-search-cancel-button]:hidden"
        />
        {typed ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute top-1/2 right-1 size-11 -translate-y-1/2 text-muted-foreground"
            aria-label="Clear search"
            onClick={() => applySearch('')}
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        className="relative h-12.5 w-12.5 shrink-0 gap-2 px-0 md:w-auto md:px-5"
        onClick={onOpenFilters}
        aria-label={
          filterCount > 0 ? `Open filters, ${filterCount} active` : 'Open filters'
        }
      >
        <SlidersHorizontal className="size-5" aria-hidden />
        <span className="hidden md:inline">Filters</span>
        {filterCount > 0 ? (
          <span
            aria-hidden
            className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground tabular-nums md:static"
          >
            {filterCount}
          </span>
        ) : null}
      </Button>
    </form>
  );
}
