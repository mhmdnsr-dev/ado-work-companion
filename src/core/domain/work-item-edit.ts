import type { IdentityRef, JsonPatchOperation, WorkItem } from '../types/work-items';
import {
  fieldNumber,
  fieldString,
  fieldValue,
  identityUniqueName,
} from './work-item-fields';

/** The full edit form, as the strings its inputs hold. */
export interface WorkItemFormValues {
  title: string;
  description: string;
  state: string;
  assignee: string;
  priority: string;
  area: string;
  iteration: string;
  tags: string;
  originalEstimate: string;
  remainingWork: string;
  completedWork: string;
}

const DESCRIPTION = 'System.Description';

const HOUR_FIELDS = {
  originalEstimate: 'Microsoft.VSTS.Scheduling.OriginalEstimate',
  remainingWork: 'Microsoft.VSTS.Scheduling.RemainingWork',
  completedWork: 'Microsoft.VSTS.Scheduling.CompletedWork',
} as const;

/** Newer ADO projects can store long text as Markdown instead of HTML. */
function isMarkdownDescription(item: WorkItem): boolean {
  return item.multilineFieldsFormat?.[DESCRIPTION]?.toLowerCase() === 'markdown';
}

/** Readable plain text for an HTML field. Formatting is lost, so never save it back. */
export function htmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function plainTextToHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\r?\n/g, '<br>');
}

/** True when editing the description as plain text would drop formatting. */
export function hasRichDescription(item: WorkItem): boolean {
  if (isMarkdownDescription(item)) return false;
  return /<(?!\/?(?:p|div|br|span)\b)[a-z]/i.test(fieldString(item, DESCRIPTION));
}

export function workItemFormValues(item: WorkItem): WorkItemFormValues {
  const hours = (field: string) => {
    const value = fieldNumber(item, field);
    return value == null ? '' : String(value);
  };
  const assigned = fieldValue(item, 'System.AssignedTo');
  const description = fieldString(item, DESCRIPTION);
  return {
    title: fieldString(item, 'System.Title'),
    description: isMarkdownDescription(item) ? description : htmlToPlainText(description),
    state: fieldString(item, 'System.State'),
    assignee: identityUniqueName(
      typeof assigned === 'object' && assigned !== null
        ? (assigned as IdentityRef)
        : { uniqueName: fieldString(item, 'System.AssignedTo') },
    ),
    priority: String(fieldNumber(item, 'Microsoft.VSTS.Common.Priority') ?? 2),
    area: fieldString(item, 'System.AreaPath'),
    iteration: fieldString(item, 'System.IterationPath'),
    tags: fieldString(item, 'System.Tags'),
    originalEstimate: hours(HOUR_FIELDS.originalEstimate),
    remainingWork: hours(HOUR_FIELDS.remainingWork),
    completedWork: hours(HOUR_FIELDS.completedWork),
  };
}

/**
 * Patches for the fields the person changed, and only those. The form shows the
 * description as plain text, so writing back an untouched one would erase its
 * formatting.
 */
export function buildWorkItemEditPatches(
  item: WorkItem,
  values: WorkItemFormValues,
): JsonPatchOperation[] {
  const before = workItemFormValues(item);
  const operations: JsonPatchOperation[] = [];
  const changed = (key: keyof WorkItemFormValues) =>
    values[key].trim() !== before[key].trim();
  const set = (field: string, value: unknown) =>
    operations.push({ op: 'add', path: `/fields/${field}`, value });

  if (changed('title')) set('System.Title', values.title.trim());
  if (changed('description')) {
    const text = values.description.trim();
    set(DESCRIPTION, isMarkdownDescription(item) ? text : plainTextToHtml(text));
  }
  if (changed('state')) set('System.State', values.state.trim());
  if (changed('priority')) set('Microsoft.VSTS.Common.Priority', Number(values.priority));
  if (changed('tags')) set('System.Tags', values.tags.trim());
  if (changed('assignee')) {
    if (values.assignee.trim()) set('System.AssignedTo', values.assignee.trim());
    else operations.push({ op: 'remove', path: '/fields/System.AssignedTo' });
  }
  if (changed('area') && values.area.trim()) set('System.AreaPath', values.area.trim());
  if (changed('iteration') && values.iteration.trim())
    set('System.IterationPath', values.iteration.trim());

  for (const [key, field] of Object.entries(HOUR_FIELDS)) {
    const name = key as keyof typeof HOUR_FIELDS;
    if (!changed(name)) continue;
    const text = values[name].trim();
    if (!text) operations.push({ op: 'remove', path: `/fields/${field}` });
    else if (Number.isFinite(Number(text))) set(field, Number(text));
  }
  return operations;
}

function comparable(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'object' && 'uniqueName' in value)
    return identityUniqueName(value as IdentityRef);
  return JSON.stringify(value);
}

/**
 * Fields a patch writes that differ between two versions of the item: what the
 * person was looking at, and what is on the server now. Links count as one
 * field, because link patches point at positions in the list.
 */
export function findPatchConflicts(
  base: WorkItem,
  latest: WorkItem,
  operations: JsonPatchOperation[],
): string[] {
  const conflicts = new Set<string>();
  for (const { op, path } of operations) {
    if (path.startsWith('/fields/')) {
      const field = path.slice('/fields/'.length);
      if (comparable(fieldValue(base, field)) !== comparable(fieldValue(latest, field)))
        conflicts.add(field);
    } else if (path.startsWith('/relations/') && op !== 'add') {
      const urls = (item: WorkItem) =>
        JSON.stringify((item.relations ?? []).map((link) => [link.rel, link.url]));
      if (urls(base) !== urls(latest)) conflicts.add('relations');
    }
  }
  return [...conflicts];
}
