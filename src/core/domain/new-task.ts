import type { WorkItemType } from '../types/metadata';
import type { JsonPatchOperation, WorkItem } from '../types/work-items';
import { fieldString } from './work-item-fields';
import {
  getWorkItemChildIds,
  getWorkItemParentId,
  HIERARCHY_PARENT_REL,
} from './work-item-hierarchy';
import { buildWorkItemLinkPatches } from './work-item-links';

const TASK = 'task';
/** What the standard processes break down into tasks. */
const STORY_TYPES = new Set([
  'user story',
  'product backlog item',
  'requirement',
  'issue',
]);
/** These hold stories, or nothing. */
const NEVER_TAKE_TASKS = new Set(['epic', 'feature', 'initiative', TASK]);

/** Whether "add a task" makes sense under this item. */
export function takesTasks(item: WorkItem): boolean {
  const type = fieldString(item, 'System.WorkItemType').trim().toLowerCase();
  if (STORY_TYPES.has(type)) return true;
  // Some teams plan tasks under bugs or their own types. Those show it by having some.
  return !NEVER_TAKE_TASKS.has(type) && getWorkItemChildIds(item).length > 0;
}

/** The story an item belongs to: itself when it is one, or its parent. */
export function storyIdOf(item: WorkItem): number | null {
  return takesTasks(item) ? (item.id ?? null) : getWorkItemParentId(item);
}

/** The project's types that are broken down into tasks. */
export function storyTypeNames(types: readonly WorkItemType[]): string[] {
  return types
    .map((type) => type.name)
    .filter((name) => STORY_TYPES.has(name.trim().toLowerCase()));
}

/** The project's Task type, or null when the process has none. */
export function findTaskType(types: readonly WorkItemType[]): WorkItemType | null {
  return types.find((type) => type.name.trim().toLowerCase() === TASK) ?? null;
}

/** Fields for a new task under a story: same sprint and area, mine, with its hours. */
export function buildNewTaskPatches({
  organization,
  story,
  type,
  title,
  hours,
  assignee,
  sprint,
}: {
  organization: string;
  story: WorkItem;
  type: WorkItemType;
  title: string;
  /** Null when not estimated. */
  hours: number | null;
  assignee: string;
  /** An iteration path. The story's own when left out. */
  sprint?: string;
}): JsonPatchOperation[] {
  // Scrum tasks have no Original Estimate, and ADO refuses fields a type lacks.
  const has = (field: string) =>
    !type.fields?.length || type.fields.some((known) => known.referenceName === field);
  const values: [field: string, value: string | number | null][] = [
    ['System.Title', title.trim()],
    ['System.AssignedTo', assignee.trim()],
    ['System.IterationPath', sprint || fieldString(story, 'System.IterationPath')],
    ['System.AreaPath', fieldString(story, 'System.AreaPath')],
    ['Microsoft.VSTS.Scheduling.OriginalEstimate', hours],
    ['Microsoft.VSTS.Scheduling.RemainingWork', hours],
  ];
  return [
    ...values
      .filter(([field, value]) => value !== '' && value !== null && has(field))
      .map(([field, value]) => ({ op: 'add' as const, path: `/fields/${field}`, value })),
    ...buildWorkItemLinkPatches({
      organization,
      linkType: HIERARCHY_PARENT_REL,
      targetIds: [story.id!],
    }),
  ];
}
