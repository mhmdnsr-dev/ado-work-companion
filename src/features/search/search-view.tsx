'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  FolderKanban,
  List,
  ListTree,
  Plus,
  RefreshCw,
  SearchX,
  SlidersHorizontal,
  SquareMinus,
  SquarePlus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys, STORAGE_KEYS } from '@core/constants';
import {
  buildWorkItemHierarchy,
  clearCollapsedTreeIds,
  clearWorkItemFilters,
  collectHierarchyParentIds,
  emptyWorkItemFilters,
  fieldString,
  findCurrentIterationPath,
  identityDisplayName,
  identityUniqueName,
  parseCollapsedTreeIds,
  parseWorkItemFilters,
  saveCollapsedTreeIds,
  saveWorkItemFilters,
  type WorkItemFiltersState,
} from '@core/domain';
import { SearchIcon } from '@/components/icons';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSearchResults } from '@/features/search/use-search-results';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { WorkItemCreateDialog } from '@/features/work-items/work-item-create-dialog';
import {
  WorkItemFilterChips,
  type ActiveFilterChip,
} from '@/features/work-items/work-item-filter-chips';
import {
  WorkItemFiltersSheet,
  type WorkItemFiltersPatch,
} from '@/features/work-items/work-item-filters-sheet';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import { WorkItemTree } from '@/features/work-items/work-item-tree';
import { createLocalStorageAdapter } from '@/lib/adapters';
import { cn } from '@/lib/utils';

const WorkItemDetailSheet = dynamic(
  () =>
    import('@/features/work-items/work-item-detail-sheet').then((mod) => ({
      default: mod.WorkItemDetailSheet,
    })),
  { ssr: false },
);

const PAGE = { list: 20, hierarchy: 10 };
const TYPING_PAUSE_MS = 400;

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
          <Button asChild className="touch-target h-11">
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

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function SearchContent({
  organization,
  project,
}: {
  organization: string;
  project: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const storage = useMemo(() => createLocalStorageAdapter(), []);

  const [filters, setFilters] = useState<WorkItemFiltersState>(() => ({
    ...(parseWorkItemFilters(
      read(STORAGE_KEYS.WORK_ITEM_FILTERS),
      organization,
      project,
    ) ?? emptyWorkItemFilters(organization, project)),
    // Older versions saved a view here; Search always looks at everything.
    scope: 'all',
  }));
  const [typed, setTyped] = useState(filters.search);
  const [collapsedIds, setCollapsedIds] = useState(
    () =>
      new Set(
        parseCollapsedTreeIds(
          read(STORAGE_KEYS.WORK_ITEM_TREE_COLLAPSED),
          organization,
          project,
        ),
      ),
  );
  const [pages, setPages] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const { typeFilter, stateFilter, teamId, sprintPath, assignedTo, displayMode } =
    filters;

  const itemParam = searchParams.get('item');
  const selectedId = itemParam && /^\d+$/.test(itemParam) ? Number(itemParam) : null;

  const options = useProjectOptions({
    organization,
    project,
    teamId,
    loadPeople: filterOpen || createOpen || (assignedTo !== '' && assignedTo !== '@Me'),
  });
  const { teams, teamName, stateLookup, typeLookup, people } = options;

  function patchFilters(patch: WorkItemFiltersPatch) {
    setFilters((current) => ({ ...current, ...patch }));
    setPages(1);
  }

  function applySearch(text: string) {
    setTyped(text);
    patchFilters({ search: text.trim() });
  }

  // Search while typing, once there's enough to go on and a short pause.
  useEffect(() => {
    const text = typed.trim();
    if (text === filters.search || (text.length === 1 && !/\d/.test(text))) return;
    const timer = window.setTimeout(() => {
      setFilters((current) => ({ ...current, search: text }));
      setPages(1);
    }, TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [typed, filters.search]);

  const sprintOptions = options.iterations.map((iteration) => ({
    value: iteration.path || iteration.name,
    label: iteration.name,
    description: iteration.path,
  }));
  const assigneeOptions = [
    { value: '@Me', label: 'Assigned to me' },
    { value: '__unassigned__', label: 'Unassigned' },
    ...people.map((person) => ({
      value: identityUniqueName(person),
      label: person.displayName || person.uniqueName || 'User',
      description: person.uniqueName,
    })),
  ];
  const labelOf = (list: { value: string; label: string }[], value: string) =>
    list.find((option) => option.value === value)?.label ?? value;

  const candidates: (ActiveFilterChip | false)[] = [
    typeFilter !== 'all' && {
      key: 'type',
      label: `Type: ${typeFilter}`,
      onRemove: () => patchFilters({ typeFilter: 'all' }),
    },
    stateFilter !== 'open' && {
      key: 'state',
      label: stateFilter === 'closed' ? 'Status: Done / closed' : 'Status: All',
      onRemove: () => patchFilters({ stateFilter: 'open' }),
    },
    teamId !== '' && {
      key: 'team',
      label: `Team: ${teamName || teamId}`,
      onRemove: () => patchFilters({ teamId: '', sprintPath: '' }),
    },
    sprintPath !== '' && {
      key: 'sprint',
      label: `Sprint: ${labelOf(sprintOptions, sprintPath)}`,
      onRemove: () => patchFilters({ sprintPath: '' }),
    },
    assignedTo !== '' && {
      key: 'assignee',
      label:
        assignedTo === '@Me'
          ? 'Assigned to me'
          : `Assigned: ${labelOf(assigneeOptions, assignedTo)}`,
      onRemove: () => patchFilters({ assignedTo: '' }),
    },
    // Otherwise children silently disappear from the tree and the count drops.
    displayMode === 'hierarchy' &&
      !filters.includeChildren && {
        key: 'children',
        label: 'Matching children only',
        onRemove: () => patchFilters({ includeChildren: true }),
      },
  ];
  const chips = candidates.filter((chip): chip is ActiveFilterChip => chip !== false);
  const recent = filters.search === '' && chips.every((chip) => chip.key === 'children');

  const results = useSearchResults({ project, teamName, filters, recent });
  const items = useMemo(() => results.data?.items ?? [], [results.data?.items]);
  const contextIds = useMemo(
    () => new Set(results.data?.contextIds ?? []),
    [results.data?.contextIds],
  );
  const roots = useMemo(() => buildWorkItemHierarchy(items).roots, [items]);
  const parentIds = useMemo(() => collectHierarchyParentIds(roots), [roots]);
  const allCollapsed =
    parentIds.length > 0 && parentIds.every((id) => collapsedIds.has(id));
  const tree = displayMode === 'hierarchy';
  const shown = pages * PAGE[displayMode];
  const hidden = Math.max(0, (tree ? roots.length : items.length) - shown);
  const matched = items.filter((item) => !contextIds.has(item.id ?? 0)).length;
  const count = `${matched}${results.data?.capped ? '+' : ''} work item${matched === 1 ? '' : 's'}`;

  function clearFilters() {
    patchFilters({
      typeFilter: 'all',
      stateFilter: 'open',
      teamId: '',
      sprintPath: '',
      assignedTo: '',
      includeChildren: true,
    });
  }

  async function saveFilters() {
    try {
      await saveWorkItemFilters(storage, { ...filters, organization, project });
      toast.success('Filters saved for this project');
    } catch {
      toast.error('Could not save filters');
    }
  }

  async function resetFilters() {
    setFilters(emptyWorkItemFilters(organization, project));
    setTyped('');
    setCollapsedIds(new Set());
    setPages(1);
    try {
      await Promise.all([clearWorkItemFilters(storage), clearCollapsedTreeIds(storage)]);
      toast.success('Filters reset');
    } catch {
      toast.error('Could not clear saved filters');
    }
  }

  function updateCollapsed(next: Set<number>) {
    setCollapsedIds(next);
    void saveCollapsedTreeIds(storage, organization, project, next).catch(() => {
      // Remembering the tree shape is a convenience; never block on it.
    });
  }

  function openItem(id: number) {
    router.push(`${pathname}?item=${id}`, { scroll: false });
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
  }

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <header className="hidden items-center justify-between gap-4 md:flex">
        <h1 className="text-3xl font-extrabold">Search</h1>
        <Button type="button" className="h-11 px-5" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden />
          New work item
        </Button>
      </header>

      <form
        role="search"
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          applySearch(typed);
          // Dismiss the phone keyboard so the results are visible.
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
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
          onClick={() => setFilterOpen(true)}
          aria-label={
            chips.length > 0 ? `Open filters, ${chips.length} active` : 'Open filters'
          }
        >
          <SlidersHorizontal className="size-5" aria-hidden />
          <span className="hidden md:inline">Filters</span>
          {chips.length > 0 ? (
            <span
              aria-hidden
              className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground tabular-nums md:static"
            >
              {chips.length}
            </span>
          ) : null}
        </Button>
      </form>

      <WorkItemFilterChips chips={chips} onClearAll={clearFilters} />

      {itemParam && selectedId === null ? (
        <Alert variant="destructive">
          <AlertTitle>Invalid work item link</AlertTitle>
          <AlertDescription>The work item ID in this URL is not valid.</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex min-h-11 items-center justify-between gap-2 px-1.5">
        <div className="min-w-0">
          {recent ? <h2 className="text-lg font-bold">Your recent items</h2> : null}
          <p
            role="status"
            className={cn('text-sm text-muted-foreground', recent && 'sr-only')}
          >
            {results.isLoading
              ? 'Searching…'
              : tree
                ? `${count} in ${plural(roots.length, 'group')}`
                : count}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {tree && parentIds.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 text-muted-foreground"
              aria-label={allCollapsed ? 'Expand all' : 'Collapse all'}
              onClick={() => updateCollapsed(new Set(allCollapsed ? [] : parentIds))}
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
                onClick={() => patchFilters({ displayMode: mode })}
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
            disabled={results.isFetching}
            onClick={() => void results.refetch()}
          >
            <RefreshCw
              className={cn('size-4.5', results.isFetching && 'animate-spin')}
              aria-hidden
            />
          </Button>
        </div>
      </div>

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
          title={recent ? 'Nothing recent' : 'No work items match'}
          description={
            recent
              ? 'Type a title or an ID above to find any work item.'
              : chips.length > 0
                ? 'Your filters may be hiding it.'
                : stateFilter === 'open'
                  ? 'Only open items are searched. It may already be done.'
                  : 'Try fewer or different words.'
          }
          action={
            recent ? undefined : chips.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="h-11"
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
              onOpen={openItem}
              selectedId={selectedId}
              contextIds={contextIds}
              stateLookup={stateLookup}
              typeLookup={typeLookup}
            />
          ) : (
            <ul
              aria-label="Work items"
              className="divide-y divide-border overflow-hidden rounded-xl bg-card"
            >
              {items.slice(0, shown).map((item) => (
                <li key={item.id} className="flex">
                  <WorkItemRow
                    item={item}
                    typeLookup={typeLookup}
                    meta={[
                      String(item.id),
                      fieldString(item, 'System.State'),
                      identityDisplayName(item.fields?.['System.AssignedTo']) ||
                        'Unassigned',
                    ]}
                    onOpen={openItem}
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
              className="h-11 w-full"
              onClick={() => setPages(pages + 1)}
            >
              Show more ({hidden})
            </Button>
          ) : results.data?.capped ? (
            <p className="text-center text-sm text-muted-foreground">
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
        onReset={() => void resetFilters()}
        onSave={() => void saveFilters()}
      />

      <WorkItemCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        project={project}
        people={people}
        iterations={sprintOptions}
        workItemTypes={options.workItemTypes.map((type) => type.name)}
        defaultIterationPath={findCurrentIterationPath(options.iterations)}
        onCreated={(item) => {
          void refresh();
          if (item.id) {
            toast.success(`Created #${item.id}`);
            openItem(item.id);
          }
        }}
      />

      <WorkItemDetailSheet
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) router.replace(pathname, { scroll: false });
        }}
        workItemId={selectedId}
        project={project}
        onChanged={() => void refresh()}
      />

      <Button
        type="button"
        size="icon"
        className="above-tab-bar fixed right-4 z-30 size-14 shadow-lg md:hidden"
        onClick={() => setCreateOpen(true)}
        aria-label="New work item"
      >
        <Plus className="size-6" />
      </Button>
    </div>
  );
}
