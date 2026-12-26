'use client';

import { useMemo, useState } from 'react';
import { FileSearch, RefreshCw, Search } from 'lucide-react';

import { filterRunnableQueries } from '@core/domain';
import type { QueryHierarchyItem } from '@core/types';
import { SearchIcon } from '@/components/icons';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QueryRow, QueryTree } from '@/features/queries/query-tree';
import type { QueryLibrary as Library } from '@/features/queries/use-query-library';
import { cn } from '@/lib/utils';

/** Saved queries by folder, or a flat list while searching. */
export function QueryLibrary({
  library,
  selectedId,
  onSelect,
  className,
}: {
  library: Library;
  selectedId: string | null;
  onSelect: (query: QueryHierarchyItem) => void;
  className?: string;
}) {
  const { listQuery, roots, expandedIds, loadingFolderId, expandFolder, refresh } =
    library;
  const [search, setSearch] = useState('');
  const searchable = useMemo(() => filterRunnableQueries(roots, search), [roots, search]);

  const showSearchResults = search.trim().length > 0;

  return (
    <section aria-label="Saved queries" className={className}>
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="queries-search"
            type="search"
            enterKeyHint="search"
            aria-label="Search saved queries"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search saved queries"
            className="h-12.5 ps-11.5 text-base md:text-base"
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-12.5 shrink-0 text-muted-foreground"
          aria-label="Refresh queries"
          title="Refresh queries"
          disabled={listQuery.isFetching}
          onClick={refresh}
        >
          <RefreshCw className={cn('size-4', listQuery.isFetching && 'animate-spin')} />
        </Button>
      </form>

      {listQuery.isError ? (
        <ErrorState
          title="Could not load queries"
          error={listQuery.error}
          onRetry={refresh}
          retrying={listQuery.isFetching}
        />
      ) : listQuery.isLoading ? (
        <RowsSkeleton rows={5} />
      ) : roots.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No saved queries"
          description="Create queries in Azure DevOps (My Queries or Shared Queries) and they show up here."
        />
      ) : showSearchResults && searchable.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No queries match"
          description={`Nothing named or filed under “${search.trim()}”.`}
          action={
            <Button
              type="button"
              variant="outline"
              className="touch-target h-11"
              onClick={() => setSearch('')}
            >
              Clear search
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl bg-card">
          {showSearchResults ? (
            <ul role="list" aria-label="Matching queries" className="flex flex-col">
              {searchable.map(({ item }) => (
                <li key={item.id}>
                  <QueryRow
                    item={item}
                    depth={0}
                    selected={selectedId === item.id}
                    expanded={false}
                    loading={false}
                    showPath
                    onActivate={() => onSelect(item)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <QueryTree
              nodes={roots}
              depth={0}
              selectedId={selectedId}
              expandedIds={expandedIds}
              loadingFolderId={loadingFolderId}
              onSelect={onSelect}
              onToggle={(folder) => void expandFolder(folder)}
            />
          )}
        </div>
      )}
    </section>
  );
}
