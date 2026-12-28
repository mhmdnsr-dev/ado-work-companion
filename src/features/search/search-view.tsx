'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus, SearchX } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import {
  CURRENT_SPRINT,
  buildWorkItemHierarchy,
  collectHierarchyParentIds,
  currentIterationPaths,
  openedToShow,
  identityUniqueName,
} from '@core/domain';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { activeFilterChips } from '@/features/search/active-filters';
import { QuickFilters } from '@/features/search/quick-filters';
import { ResultsToolbar } from '@/features/search/results-toolbar';
import { SavedSections } from '@/features/search/saved-sections';
import { SearchBox } from '@/features/search/search-box';
import { searchRowMeta } from '@/features/search/search-row-meta';
import { useSearchFilters } from '@/features/search/use-search-filters';
import { useSearchResults } from '@/features/search/use-search-results';
import { useCreateItem } from '@/features/work-items/create-item-provider';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { SelectButton } from '@/features/work-items/select-button';
import { SelectionBar } from '@/features/work-items/selection-bar';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { useSavedItems } from '@/features/work-items/use-saved-items';
import { WorkItemFilterChips } from '@/features/work-items/work-item-filter-chips';
import { WorkItemFiltersSheet } from '@/features/work-items/work-item-filters-sheet';
import { useStories } from '@/features/work-items/use-stories';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import { WorkItemTree } from '@/features/work-items/work-item-tree';
import { useOpenItem, useSelection } from '@/hooks';
import { cn } from '@/lib/utils';

const PAGE = { list: 20, hierarchy: 10 };

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? '' : 's'}`;

export function SearchView() {
  const { settings } = useConnection();
  const project = settings.project?.trim() ?? '';

  if (!project) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="Choose a project first"
        description="Search looks inside one project. Pick it in Settings."
        action={
          <Button asChild>
            <Link href="/settings">Open Settings</Link>
          </Button>
        }
      />
    );
  }
  return (
    <SearchContent
      key={`${settings.organization}::${project}`}
      organization={settings.organization}
      project={project}
    />
  );
}

function SearchContent({
  organization,
  project,
}: {
  organization: string;
  project: string;
}) {
  const queryClient = useQueryClient();
  const openItem = useOpenItem();
  const search = useSearchFilters(organization, project);
  const { filters, patchFilters, clearFilters, collapsedIds, updateCollapsed } = search;
  const { create } = useCreateItem();
  const selection = useSelection();
  const [filterOpen, setFilterOpen] = useState(false);
  const { teamId, assignedTo, displayMode } = filters;

  const options = useProjectOptions({
    organization,
    project,
    teamId,
    loadPeople: filterOpen || (assignedTo !== '' && assignedTo !== '@Me'),
  });
  const { teams, teamName, stateLookup, typeLookup, people } = options;

  const sprintOptions = [
    { value: CURRENT_SPRINT, label: 'This sprint', description: 'The one running today' },
    ...options.iterationOptions,
  ];
  const currentSprints = useMemo(
    () =>
      options.iterationsLoading ? null : [...currentIterationPaths(options.iterations)],
    [options.iterationsLoading, options.iterations],
  );
  const assigneeOptions = [
    { value: '@Me', label: 'Assigned to me' },
    { value: '__unassigned__', label: 'Unassigned' },
    ...people.map((person) => ({
      value: identityUniqueName(person),
      label: person.displayName || person.uniqueName || 'User',
      description: person.uniqueName,
    })),
  ];
  const chips = activeFilterChips({
    filters,
    teamName,
    sprintOptions,
    assigneeOptions,
    patchFilters,
  });
  const recent = filters.search === '' && chips.every((chip) => chip.key === 'children');

  const results = useSearchResults({
    project,
    teamName,
    filters,
    recent,
    currentSprints,
  });
  const items = useMemo(() => results.data?.items ?? [], [results.data?.items]);
  const contextIds = useMemo(
    () => new Set(results.data?.contextIds ?? []),
    [results.data?.contextIds],
  );
  // The empty box lists pinned and opened items first; don't repeat them below.
  const saved = useSavedItems();
  const above = recent ? [...saved.pinned, ...openedToShow(saved)] : [];
  const rows = items.filter((item) => !above.includes(item.id ?? 0));
  const roots = useMemo(() => buildWorkItemHierarchy(items).roots, [items]);
  const parentIds = useMemo(() => collectHierarchyParentIds(roots), [roots]);
  const allCollapsed =
    parentIds.length > 0 && parentIds.every((id) => collapsedIds.has(id));
  const tree = displayMode === 'hierarchy';
  const shown = search.pages * PAGE[displayMode];
  const hidden = Math.max(0, (tree ? roots.length : rows.length) - shown);
  const visible = tree ? [] : rows.slice(0, shown);
  const { storyLine } = useStories(visible, project);
  const matched = items.filter((item) => !contextIds.has(item.id ?? 0)).length;
  const count = `${matched}${results.data?.capped ? '+' : ''} work item${matched === 1 ? '' : 's'}`;

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
  }

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <header className="hidden items-center justify-between gap-4 md:flex">
        <h1 className="text-title">Search</h1>
        <Button type="button" className="px-5" onClick={create}>
          <Plus className="size-4" aria-hidden />
          New work item
        </Button>
      </header>

      <SearchBox
        typed={search.typed}
        setTyped={search.setTyped}
        applySearch={search.applySearch}
        filterCount={chips.length}
        onOpenFilters={() => setFilterOpen(true)}
      />

      <QuickFilters
        active={chips.flatMap((chip) => chip.quick ?? [])}
        types={options.workItemTypes}
        hasSprint={currentSprints?.length !== 0}
        patchFilters={patchFilters}
      />
      <WorkItemFilterChips
        chips={chips.filter((chip) => !chip.quick)}
        total={chips.length}
        onClearAll={clearFilters}
      />

      {openItem.invalid ? (
        <Alert variant="destructive">
          <AlertTitle>Invalid work item link</AlertTitle>
          <AlertDescription>The work item ID in this URL is not valid.</AlertDescription>
        </Alert>
      ) : null}

      {recent ? (
        <SavedSections
          project={project}
          typeLookup={typeLookup}
          stateLookup={stateLookup}
          onOpen={openItem.open}
        />
      ) : null}

      <ResultsToolbar
        recent={recent}
        status={
          results.isLoading
            ? 'Searching…'
            : tree
              ? `${count} in ${plural(roots.length, 'group')}`
              : count
        }
        displayMode={displayMode}
        onDisplayMode={(mode) => {
          // The tree has no tick boxes.
          selection.stop();
          patchFilters({ displayMode: mode });
        }}
        select={
          !tree && rows.length > 0 ? (
            <SelectButton
              selection={selection}
              ids={visible.map((item) => item.id!)}
              list={recent ? 'Recent activity' : 'Work items'}
            />
          ) : null
        }
        allCollapsed={tree && parentIds.length > 0 ? allCollapsed : null}
        onToggleAll={() => updateCollapsed(new Set(allCollapsed ? [] : parentIds))}
        refreshing={results.isFetching}
        onRefresh={() => void refresh()}
      />

      {results.isError ? (
        <ErrorState
          title="Could not search"
          error={results.error}
          onRetry={() => void results.refetch()}
          retrying={results.isFetching}
        />
      ) : results.isLoading ? (
        <RowsSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={recent ? 'No recent activity' : 'No work items match'}
          description={
            recent
              ? 'Type a title or an ID above to find any work item.'
              : chips.length > 0
                ? 'Your filters may be hiding it.'
                : filters.stateFilter === 'open'
                  ? 'Only open items are searched. It may already be done.'
                  : 'Try fewer or different words.'
          }
          action={
            recent ? undefined : chips.length > 0 ? (
              <Button
                type="button"
                variant="outline"

                onClick={clearFilters}
              >
                Clear filters
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"

                onClick={() => patchFilters({ stateFilter: 'all' })}
              >
                Include done items
              </Button>
            )
          }
        />
      ) : (
        <div
          className={cn(
            'space-y-3 transition-opacity',
            results.isPlaceholderData && 'opacity-60',
          )}
        >
          {tree ? (
            <WorkItemTree
              label="Work items"
              roots={roots.slice(0, shown)}
              collapsedIds={collapsedIds}
              onToggle={(id) => {
                const next = new Set(collapsedIds);
                if (!next.delete(id)) next.add(id);
                updateCollapsed(next);
              }}
              onOpen={openItem.open}
              selectedId={openItem.selectedId}
              contextIds={contextIds}
              stateLookup={stateLookup}
              typeLookup={typeLookup}
            />
          ) : rows.length === 0 ? (
            <p className="rounded-xl bg-card px-card py-3.5 text-meta text-muted-foreground">
              Your other recent items are all listed above.
            </p>
          ) : (
            <ul
              aria-label="Work items"
              className="divide-y divide-border overflow-hidden rounded-xl bg-card"
            >
              {visible.map((item) => (
                <li key={item.id} className="flex">
                  <WorkItemRow
                    plain
                    story={storyLine(item)}
                    item={item}
                    typeLookup={typeLookup}
                    stateLookup={stateLookup}
                    meta={searchRowMeta(item)}
                    onOpen={selection.active ? selection.toggle : openItem.open}
                    selected={selection.active ? selection.ids.has(item.id!) : undefined}
                    className="pe-4"
                  />
                </li>
              ))}
            </ul>
          )}
          {hidden > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={search.showMore}
            >
              Show more ({hidden})
            </Button>
          ) : results.data?.capped ? (
            <p className="text-center text-meta text-muted-foreground">
              These are the latest 100. Add words or filters to narrow it down.
            </p>
          ) : null}
        </div>
      )}

      <WorkItemFiltersSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        project={project}
        filters={filters}
        onChange={patchFilters}
        typeOptions={options.workItemTypes.map((type) => ({
          value: type.name,
          label: type.name,
          description: type.description,
        }))}
        teamOptions={teams.map((team) => ({
          value: team.id,
          label: team.name,
          description: team.description,
        }))}
        sprintOptions={sprintOptions}
        assigneeOptions={assigneeOptions}
        typesLoading={options.typesLoading}
        sprintsLoading={options.iterationsLoading}
        peopleLoading={options.peopleLoading}
        showPeopleHint={!teamName && people.length === 0}
        onReset={() => void search.resetFilters()}
        onSave={() => void search.saveFilters()}
      />

      <SelectionBar
        selection={selection}
        items={visible}
        project={project}
        onUpdated={refresh}
      />

      <OpenItemSheet project={project} onChanged={() => void refresh()} />
    </div>
  );
}
