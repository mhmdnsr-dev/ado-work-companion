import { SlidersHorizontal } from 'lucide-react';

import { SearchField } from '@/components/shared/search-field';
import { Button } from '@/components/ui/button';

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
      <SearchField
        label="Search work items"
        placeholder="Title or ID"
        value={typed}
        onChange={setTyped}
        onClear={() => applySearch('')}
      >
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
      </SearchField>
    </form>
  );
}
