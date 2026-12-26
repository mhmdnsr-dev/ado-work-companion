import type { WorkItemStateColor } from '../types/metadata';
import type { JsonPatchOperation, WorkItem } from '../types/work-items';
import { workItemFormValues } from './work-item-edit';
import { fieldString, identityDisplayName } from './work-item-fields';

const FIELDS = {
  state: 'System.State',
  sprint: 'System.IterationPath',
  assignee: 'System.AssignedTo',
} as const;

/** One new value for several items. An empty assignee means nobody. */
export interface BulkChange {
  kind: keyof typeof FIELDS;
  value: string;
}

/** What one item changes from, and how. */
export interface BulkStep {
  item: WorkItem;
  /** The value shown before the change, such as "Active" or a sprint's name. */
  from: string;
  operations: JsonPatchOperation[];
}

/** States every one of these types has, in the first type's order. */
export function commonStates(
  statesByType: ReadonlyArray<readonly WorkItemStateColor[]>,
): WorkItemStateColor[] {
  const [first = [], ...others] = statesByType;
  return first.filter(
    ({ name, category }) =>
      // "Removed" takes items off every board, so it isn't offered for many at once.
      category !== 'Removed' &&
      others.every((states) => states.some((state) => state.name === name)),
  );
}

function currentValue(item: WorkItem, kind: BulkChange['kind']): string {
  return kind === 'assignee'
    ? workItemFormValues(item).assignee
    : fieldString(item, FIELDS[kind]);
}

function currentLabel(item: WorkItem, kind: BulkChange['kind']): string {
  if (kind === 'assignee')
    return identityDisplayName(item.fields?.[FIELDS.assignee]) || 'Unassigned';
  const value = fieldString(item, FIELDS[kind]);
  return kind === 'sprint' ? (value.split('\\').pop() ?? value) : value;
}

function setField(kind: BulkChange['kind'], value: string): JsonPatchOperation[] {
  const path = `/fields/${FIELDS[kind]}`;
  return value ? [{ op: 'add', path, value }] : [{ op: 'remove', path }];
}

/** Who changes, and who has the value already and is left alone. */
export function planBulkChange(
  items: readonly WorkItem[],
  { kind, value }: BulkChange,
): { steps: BulkStep[]; unchanged: WorkItem[] } {
  const steps: BulkStep[] = [];
  const unchanged: WorkItem[] = [];
  for (const item of items) {
    if (currentValue(item, kind).toLowerCase() === value.toLowerCase())
      unchanged.push(item);
    else
      steps.push({
        item,
        from: currentLabel(item, kind),
        operations: setField(kind, value),
      });
  }
  return { steps, unchanged };
}

/** Puts back the one field a bulk change set. */
export function buildBulkUndoPatches(
  before: WorkItem,
  kind: BulkChange['kind'],
): JsonPatchOperation[] {
  return setField(kind, currentValue(before, kind));
}

/** Runs `task` for every entry, a few at a time. Results keep the entries' order. */
export async function mapLimited<T, R>(
  entries: readonly T[],
  limit: number,
  task: (entry: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(entries.length);
  let next = 0;
  async function work() {
    while (next < entries.length) {
      const index = next++;
      results[index] = await task(entries[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, entries.length) }, work));
  return results;
}
