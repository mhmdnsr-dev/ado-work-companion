'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { STORAGE_KEYS } from '@core/constants';
import {
  clearCollapsedTreeIds,
  clearWorkItemFilters,
  emptyWorkItemFilters,
  parseCollapsedTreeIds,
  parseWorkItemFilters,
  saveCollapsedTreeIds,
  saveWorkItemFilters,
  type WorkItemFiltersState,
} from '@core/domain';
import type { WorkItemFiltersPatch } from '@/features/work-items/work-item-filters-sheet';
import { createLocalStorageAdapter } from '@/lib/adapters';

const TYPING_PAUSE_MS = 400;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** What Search is looking for, how far the list is opened, and the saved copy. */
export function useSearchFilters(organization: string, project: string) {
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

  return {
    filters,
    typed,
    setTyped,
    applySearch,
    patchFilters,
    clearFilters,
    saveFilters,
    resetFilters,
    collapsedIds,
    updateCollapsed,
    pages,
    showMore: () => setPages((current) => current + 1),
  };
}

export type SearchFilters = ReturnType<typeof useSearchFilters>;
