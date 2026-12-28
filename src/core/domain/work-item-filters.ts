import * as z from '../zod';

import type { StorageAdapter } from '../ports/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';

/** A `sprintPath` that follows the calendar: whatever sprint runs today. */
export const CURRENT_SPRINT = '@Current';

export const workItemFiltersSchema = z.object({
  organization: z.string(),
  project: z.string(),
  typeFilter: z._default(z.string(), 'all'),
  stateFilter: z._default(z.enum(['open', 'all', 'closed']), 'open'),
  teamId: z._default(z.string(), ''),
  sprintPath: z._default(z.string(), ''),
  assignedTo: z._default(z.string(), '@Me'),
  search: z._default(z.string(), ''),
  displayMode: z._default(z.enum(['list', 'hierarchy']), 'hierarchy'),
  scope: z._default(z.enum(['all', 'following', 'mentioned', 'activity']), 'all'),
  includeChildren: z._default(z.boolean(), true),
});

export type WorkItemFiltersState = z.infer<typeof workItemFiltersSchema>;

export function emptyWorkItemFilters(
  organization = '',
  project = '',
): WorkItemFiltersState {
  return {
    organization,
    project,
    typeFilter: 'all',
    stateFilter: 'open',
    teamId: '',
    sprintPath: '',
    assignedTo: '',
    search: '',
    displayMode: 'list',
    scope: 'all',
    includeChildren: true,
  };
}

export function parseWorkItemFilters(
  raw: string | null,
  organization: string,
  project: string,
): WorkItemFiltersState | null {
  if (!raw) return null;

  try {
    const parsed = workItemFiltersSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    if (
      parsed.data.organization !== organization.trim() ||
      parsed.data.project !== project.trim()
    ) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export async function loadWorkItemFilters(
  storage: StorageAdapter,
  organization: string,
  project: string,
): Promise<WorkItemFiltersState | null> {
  const raw = await storage.getItem(STORAGE_KEYS.WORK_ITEM_FILTERS);
  return parseWorkItemFilters(raw, organization, project);
}

export async function saveWorkItemFilters(
  storage: StorageAdapter,
  filters: WorkItemFiltersState,
): Promise<void> {
  await storage.setItem(STORAGE_KEYS.WORK_ITEM_FILTERS, JSON.stringify(filters));
}

export async function clearWorkItemFilters(storage: StorageAdapter): Promise<void> {
  await storage.removeItem(STORAGE_KEYS.WORK_ITEM_FILTERS);
}

const collapsedTreeSchema = z.object({
  organization: z.string(),
  project: z.string(),
  ids: z.array(z.int().check(z.positive())),
});

/** Reads the collapsed tree rows saved for this organization and project. */
export function parseCollapsedTreeIds(
  raw: string | null,
  organization: string,
  project: string,
): number[] {
  if (!raw) return [];
  try {
    const parsed = collapsedTreeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    if (
      parsed.data.organization !== organization.trim() ||
      parsed.data.project !== project.trim()
    ) {
      return [];
    }
    return parsed.data.ids;
  } catch {
    return [];
  }
}

export async function saveCollapsedTreeIds(
  storage: StorageAdapter,
  organization: string,
  project: string,
  ids: Iterable<number>,
): Promise<void> {
  await storage.setItem(
    STORAGE_KEYS.WORK_ITEM_TREE_COLLAPSED,
    JSON.stringify({
      organization: organization.trim(),
      project: project.trim(),
      ids: [...ids],
    }),
  );
}

export async function clearCollapsedTreeIds(storage: StorageAdapter): Promise<void> {
  await storage.removeItem(STORAGE_KEYS.WORK_ITEM_TREE_COLLAPSED);
}
