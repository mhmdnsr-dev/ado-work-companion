'use client';

import { useRef } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Pin, PinOff } from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  fieldString,
  openedToShow,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { ClockIcon } from '@/components/icons';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { searchRowMeta } from '@/features/search/search-row-meta';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useSavedItems } from '@/features/work-items/use-saved-items';
import { useStories } from '@/features/work-items/use-stories';
import { WorkItemRow } from '@/features/work-items/work-item-row';

/** Pinned items, then the ones opened last. Shown while the search box is empty. */
export function SavedSections({
  project,
  typeLookup,
  stateLookup,
  onOpen,
}: {
  project: string;
  typeLookup?: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  onOpen: (id: number) => void;
}) {
  const { api, settings } = useConnection();
  const { pinned, opened, pin, unpin } = useSavedItems();
  const pinnedHeading = useRef<HTMLHeadingElement>(null);
  const others = openedToShow({ pinned, opened });
  const ids = [...pinned, ...others].sort((a, b) => a - b);

  const query = useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'saved',
      ids: ids.join(','),
    }),
    enabled: Boolean(api && ids.length > 0),
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return fetchWorkItemsByIds(api, project, ids, signal);
    },
  });
  const byId = new Map(query.data?.map((item) => [item.id, item]));
  const load = (wanted: number[]) =>
    wanted.map((id) => byId.get(id)).filter((item): item is WorkItem => item != null);
  const pinnedItems = load(pinned);
  const openedItems = load(others);
  const { storyLine } = useStories([...pinnedItems, ...openedItems], project);
  // ADO leaves out items that are gone, instead of failing.
  const missing =
    query.isSuccess && !query.isPlaceholderData
      ? pinned.filter((id) => !byId.has(id))
      : [];

  function focusAfterUnpin(removed: number) {
    // With nothing left the section goes too, so move on to the list below.
    if (pinned.length > removed) pinnedHeading.current?.focus();
    else document.getElementById('results-heading')?.focus();
  }

  function removePin(item: WorkItem) {
    if (!unpin(item.id!)) return;
    // The button is gone now, so keep keyboard users in the section.
    focusAfterUnpin(1);
    toast.success('Unpinned', {
      action: { label: 'Undo', onClick: () => void pin(item.id!) },
    });
  }

  const row = (item: WorkItem, className?: string) => (
    <WorkItemRow
      plain
      story={storyLine(item)}
      item={item}
      typeLookup={typeLookup}
      stateLookup={stateLookup}
      meta={searchRowMeta(item)}
      onOpen={onOpen}
      className={className}
    />
  );

  return (
    <>
      {pinned.length > 0 ? (
        <section aria-labelledby="pinned-items" className="space-y-2">
          <h2
            id="pinned-items"
            ref={pinnedHeading}
            tabIndex={-1}
            className="flex items-center gap-2 px-1.5 text-heading outline-none"
          >
            <Pin className="icon-work size-5 shrink-0 fill-current" aria-hidden />
            Pinned
          </h2>
          {query.isError ? (
            <ErrorState
              title="Could not load your pinned items"
              error={query.error}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : query.isLoading ? (
            <div role="status">
              <span className="sr-only">Loading your pinned items…</span>
              <Skeleton className="h-16 rounded-xl" />
            </div>
          ) : (
            <>
              {pinnedItems.length > 0 ? (
                <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card">
                  {pinnedItems.map((item) => (
                    <li key={item.id} className="flex items-center">
                      {row(item)}
                      <button
                        type="button"
                        aria-label={`Unpin ${fieldString(item, 'System.Title')}`}
                        onClick={() => removePin(item)}
                        className="mx-1 grid size-control shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-full focus-visible:ring-inset"
                      >
                        <PinOff className="size-4.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {missing.length > 0 ? (
                <p className="px-1.5 text-meta text-muted-foreground">
                  {missing.length === 1
                    ? `Pinned item ${missing[0]} was deleted, or you can’t see it any more.`
                    : `${missing.length} pinned items were deleted, or you can’t see them any more.`}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      unpin(...missing);
                      focusAfterUnpin(missing.length);
                    }}
                    className="min-h-control px-1 font-semibold text-action"
                  >
                    Unpin
                  </button>
                </p>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {openedItems.length > 0 ? (
        <section aria-labelledby="opened-items" className="space-y-2">
          <h2 id="opened-items" className="flex items-center gap-2 px-1.5 text-heading">
            <ClockIcon className="icon-time size-5.5 shrink-0" />
            Opened in this app
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {openedItems.map((item) => (
              <li key={item.id} className="flex">
                {row(item, 'pe-4')}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
