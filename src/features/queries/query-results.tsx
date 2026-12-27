'use client';

import { useState } from 'react';
import { FileSearch, RefreshCw } from 'lucide-react';

import {
  fieldString,
  identityDisplayName,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryTypeGlyph } from '@/features/queries/query-tree';
import { RUN_TOP, useQueryRun } from '@/features/queries/use-query-run';
import { Disclosure } from '@/features/work-items/disclosure';
import { useStories } from '@/features/work-items/use-stories';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

/** The open query. Give it the query's ID as `key`, so each one starts fresh. */
export function QueryResults({
  organization,
  project,
  queryId,
  typeLookup,
  stateLookup,
  onOpen,
}: {
  organization: string;
  project: string;
  queryId: string;
  typeLookup: WorkItemTypeLookup;
  stateLookup: WorkItemStateLookup;
  onOpen: (id: number) => void;
}) {
  const { detailQuery, runQuery, canRun, rerun } = useQueryRun(
    organization,
    project,
    queryId,
  );
  const [shown, setShown] = useState(PAGE_SIZE);
  const selectedQuery = detailQuery.data?.data;
  const results = runQuery.data?.items ?? [];
  const { storyLine } = useStories(results.slice(0, shown), project);

  function onRerun() {
    if (!canRun) return;
    setShown(PAGE_SIZE);
    rerun();
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
        <RowsSkeleton rows={4} />
      </div>
    );
  }
  if (detailQuery.isError) {
    return (
      <ErrorState
        title="Could not load this query"
        error={detailQuery.error}
        onRetry={() => void detailQuery.refetch()}
        retrying={detailQuery.isFetching}
      />
    );
  }
  if (!selectedQuery) return null;

  return (
    <>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent">
          <QueryTypeGlyph type={selectedQuery.queryType} className="size-5 text-action" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-heading break-words">{selectedQuery.name}</h2>
          <p className="text-meta break-words text-muted-foreground">
            {[
              selectedQuery.isPublic == null
                ? null
                : selectedQuery.isPublic
                  ? 'Shared'
                  : 'Personal',
              selectedQuery.path,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="touch-target size-11 shrink-0 text-muted-foreground"
          aria-label="Run again"
          title="Run again"
          disabled={!canRun || runQuery.isFetching}
          onClick={onRerun}
        >
          <RefreshCw className={cn('size-4', runQuery.isFetching && 'animate-spin')} />
        </Button>
      </div>

      {canRun ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-meta text-muted-foreground" aria-live="polite">
              {runQuery.isFetching && !runQuery.data
                ? 'Running…'
                : runQuery.isError
                  ? 'Run failed'
                  : `${results.length} work item${results.length === 1 ? '' : 's'}${
                      runQuery.data?.truncated ? ` (first ${RUN_TOP})` : ''
                    }`}
            </p>
          </div>

          {runQuery.isError ? (
            <ErrorState
              title="Could not run this query"
              error={runQuery.error}
              onRetry={onRerun}
              retrying={runQuery.isFetching}
            />
          ) : runQuery.isLoading ? (
            <RowsSkeleton rows={4} />
          ) : results.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No matching work items"
              description="This query returns nothing in the project right now."
            />
          ) : (
            <div className={cn('space-y-3', runQuery.isFetching && 'opacity-60')}>
              <ul
                aria-label="Query results"
                className="divide-y divide-border overflow-hidden rounded-xl bg-card"
              >
                {results.slice(0, shown).map((item) => (
                  <li key={item.id} className="flex">
                    <WorkItemRow
                      plain
                      story={storyLine(item)}
                      item={item}
                      typeLookup={typeLookup}
                      stateLookup={stateLookup}
                      meta={[
                        String(item.id),
                        fieldString(item, 'System.State'),
                        identityDisplayName(item.fields?.['System.AssignedTo']) ||
                          'Unassigned',
                      ]}
                      onOpen={onOpen}
                      className="pe-4"
                    />
                  </li>
                ))}
              </ul>
              {results.length > shown ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full"
                  onClick={() => setShown(shown + PAGE_SIZE)}
                >
                  Show more ({results.length - shown})
                </Button>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      <Disclosure key={selectedQuery.id} title="Show WIQL">
        <pre className="font-mono text-meta break-words whitespace-pre-wrap">
          {selectedQuery.wiql?.trim() || 'No WIQL available for this item.'}
        </pre>
      </Disclosure>
    </>
  );
}
