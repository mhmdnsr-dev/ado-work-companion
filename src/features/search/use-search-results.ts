'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { adoQueryKeys } from '@core/constants';
import {
  CURRENT_SPRINT,
  buildWorkItemsListWiql,
  fieldString,
  getWorkItemChildIds,
  getWorkItemParentId,
  isClosedWorkItemState,
  type WorkItemFiltersState,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';

const MAX_RESULTS = 100;
const MAX_HIERARCHY_ITEMS = 300;
/** Ancestor levels fetched above the matches (Story → Feature → Epic → …). */
const MAX_ANCESTOR_ROUNDS = 4;

function sortByChangedDate(items: WorkItem[]): WorkItem[] {
  return [...items].sort((a, b) => {
    const aDate = fieldString(a, 'System.ChangedDate');
    const bDate = fieldString(b, 'System.ChangedDate');
    return bDate.localeCompare(aDate);
  });
}

export interface SearchResults {
  items: WorkItem[];
  /** Ancestors loaded only to group matches; the tree renders them muted. */
  contextIds: number[];
  /** There were more matches than one search loads. */
  capped: boolean;
}

/**
 * Adds the parent stories and child tasks/bugs needed to render an Azure-like
 * hierarchy, even when the current filters only matched one side of the link.
 * Ancestor-only items (for example a Feature above a matched User Story) are
 * loaded for grouping but are not expanded, so unrelated siblings stay hidden.
 * Those ancestors are reported as `contextIds`.
 */
async function enrichHierarchyItems(params: {
  api: AzureDevOpsApi;
  project: string;
  baseItems: WorkItem[];
  includeChildren: boolean;
  stateScope: WorkItemFiltersState['stateFilter'];
  signal?: AbortSignal;
}): Promise<{ items: WorkItem[]; contextIds: number[] }> {
  const { api, project, baseItems, includeChildren, stateScope, signal } = params;
  const byId = new Map<number, WorkItem>();
  for (const item of baseItems) {
    if (item.id != null && !byId.has(item.id)) byId.set(item.id, item);
  }
  const baseIds = new Set(byId.keys());

  const addItems = (items: WorkItem[]) => {
    const before = byId.size;
    for (const item of items) {
      if (item.id == null || byId.has(item.id)) continue;
      if (byId.size >= MAX_HIERARCHY_ITEMS) break;
      byId.set(item.id, item);
    }
    return byId.size !== before;
  };

  const missingParentIds = new Set<number>();
  for (const item of baseItems) {
    const parentId = getWorkItemParentId(item);
    if (parentId != null && !byId.has(parentId)) missingParentIds.add(parentId);
  }
  const parentIdsToFetch = [...missingParentIds].slice(
    0,
    Math.max(0, MAX_HIERARCHY_ITEMS - byId.size),
  );
  const directParents =
    parentIdsToFetch.length > 0
      ? await fetchWorkItemsByIds(api, project, parentIdsToFetch, signal)
      : [];
  addItems(directParents);
  const contextIds = new Set<number>();
  for (const parent of directParents) {
    if (parent.id != null) contextIds.add(parent.id);
  }

  if (includeChildren) {
    const expandable = new Map<number, WorkItem>();
    for (const item of baseItems) {
      if (item.id != null) expandable.set(item.id, item);
    }
    for (const parent of directParents) {
      if (parent.id == null) continue;
      const hasMatchedTaskOrBug = baseItems.some((base) => {
        if (getWorkItemParentId(base) !== parent.id) return false;
        const type = fieldString(base, 'System.WorkItemType').toLowerCase();
        return type === 'task' || type === 'bug';
      });
      if (hasMatchedTaskOrBug) {
        expandable.set(parent.id, parent);
        contextIds.delete(parent.id);
      }
    }

    const missingChildIds = new Set<number>();
    for (const item of expandable.values()) {
      for (const childId of getWorkItemChildIds(item)) {
        if (!byId.has(childId)) missingChildIds.add(childId);
      }
    }
    const childIdsToFetch = [...missingChildIds].slice(
      0,
      Math.max(0, MAX_HIERARCHY_ITEMS - byId.size),
    );
    if (childIdsToFetch.length > 0) {
      const children = await fetchWorkItemsByIds(api, project, childIdsToFetch, signal);
      addItems(children);
    }
  }

  // Walk up the hierarchy (Story → Feature → Epic, plus custom levels) so
  // matches sit under their full ancestry. Ancestors are context only: they
  // group the matches but their other children are never loaded.
  for (let round = 0; round < MAX_ANCESTOR_ROUNDS; round += 1) {
    const missingAncestorIds = new Set<number>();
    for (const item of byId.values()) {
      const parentId = getWorkItemParentId(item);
      if (parentId != null && !byId.has(parentId)) missingAncestorIds.add(parentId);
    }
    const ancestorIdsToFetch = [...missingAncestorIds].slice(
      0,
      Math.max(0, MAX_HIERARCHY_ITEMS - byId.size),
    );
    if (ancestorIdsToFetch.length === 0) break;
    const ancestors = await fetchWorkItemsByIds(api, project, ancestorIdsToFetch, signal);
    addItems(ancestors);
    for (const ancestor of ancestors) {
      if (ancestor.id != null) contextIds.add(ancestor.id);
    }
  }

  let items = [...byId.values()].filter((item) => {
    if (item.id == null || baseIds.has(item.id) || stateScope !== 'open') return true;
    return !isClosedWorkItemState(item);
  });
  // Hiding a closed ancestor can leave the levels above it with nothing to
  // group, so drop context rows that no longer have a loaded child.
  for (;;) {
    const parentIds = new Set(items.map(getWorkItemParentId));
    const kept = items.filter(
      (item) => item.id == null || !contextIds.has(item.id) || parentIds.has(item.id),
    );
    if (kept.length === items.length) break;
    items = kept;
  }
  return { items, contextIds: [...contextIds].filter((id) => byId.has(id)) };
}

/** "4120" or "#4120". */
function searchedId(search: string): number | null {
  const digits = /^#?(\d{1,9})$/.exec(search)?.[1];
  return digits ? Number(digits) : null;
}

/**
 * Runs a search. Without words or filters (`recent`), it lists what I viewed or changed
 * lately: the likeliest things to look for again.
 */
export function useSearchResults({
  project,
  teamName,
  filters,
  recent,
  currentSprints,
}: {
  project: string;
  teamName: string;
  filters: WorkItemFiltersState;
  recent: boolean;
  /** Null until they're known. */
  currentSprints: string[] | null;
}) {
  const { api, settings } = useConnection();
  const { displayMode, includeChildren } = filters;
  const search = filters.search.trim();
  const thisSprint = filters.sprintPath === CURRENT_SPRINT;
  const stateScope = recent ? 'all' : filters.stateFilter;

  return useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'search',
      recent: String(recent),
      type: filters.typeFilter,
      state: stateScope,
      search,
      team: teamName,
      sprint: thisSprint ? (currentSprints ?? []).join('|') : filters.sprintPath,
      assignedTo: filters.assignedTo,
      display: displayMode,
      includeChildren: String(includeChildren),
    }),
    enabled: Boolean(api && project && (!thisSprint || currentSprints)),
    // Keeps the old results in place while the next ones load.
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }): Promise<SearchResults> => {
      if (!api) throw new Error('Connection is not ready.');
      // Between two sprints nothing is in this one. Without paths, all would match.
      if (thisSprint && !currentSprints?.length)
        return { items: [], contextIds: [], capped: false };
      const areaPaths = teamName
        ? await api
            .getTeamSettings({ project, team: teamName, signal })
            .then((result) => result.data.teamFieldValues)
            .catch(() => undefined)
        : undefined;
      const id = searchedId(search);
      const [found, exact] = await Promise.all([
        api.queryByWiql({
          query: buildWorkItemsListWiql({
            project,
            scope: recent ? 'activity' : 'all',
            workItemType: filters.typeFilter,
            stateScope,
            titleContains: search.replace(/^#/, '') || undefined,
            assignedTo: filters.assignedTo || undefined,
            iterationPath: thisSprint ? undefined : filters.sprintPath || undefined,
            iterationPaths: thisSprint ? (currentSprints ?? []) : undefined,
            areaPaths,
          }),
          top: MAX_RESULTS,
          project,
          signal,
        }),
        // An ID finds its item whatever the filters say, even if it's closed.
        id
          ? api
              .getWorkItem({ id, project, signal, expand: 'Relations' })
              .then((result) => result.data)
              .catch(() => null)
          : null,
      ]);
      const ids = (found.data.workItems ?? []).map((reference) => reference.id);
      const matches = await fetchWorkItemsByIds(
        api,
        project,
        ids.filter((match) => match !== exact?.id),
        signal,
      );
      const base = exact ? [exact, ...matches] : matches;
      if (displayMode === 'list') {
        return {
          // The exact ID first, then the latest changes.
          items: exact
            ? [exact, ...sortByChangedDate(matches)]
            : sortByChangedDate(matches),
          contextIds: [],
          capped: ids.length >= MAX_RESULTS,
        };
      }
      const enriched = await enrichHierarchyItems({
        api,
        project,
        baseItems: base,
        includeChildren,
        stateScope,
        signal,
      });
      return {
        items: sortByChangedDate(enriched.items),
        contextIds: enriched.contextIds,
        capped: ids.length >= MAX_RESULTS,
      };
    },
  });
}
