import type { WorkItem } from '../types/work-items';
import { fieldNumber, fieldString, identityDisplayName } from './work-item-fields';

export interface HistoryEntry {
  rev: number;
  who: string;
  date: string;
  /** Short facts, such as "Moved to Done" or "Logged 1.5 h". Never empty. */
  changes: string[];
}

/** A revision that changed nothing worth naming. */
export const OTHER_CHANGE = 'Updated links or other fields';

const TEXT_FIELDS: Record<string, string> = {
  'System.Title': 'Changed the title',
  'System.Description': 'Edited the description',
  'Microsoft.VSTS.TCM.ReproSteps': 'Edited the repro steps',
  'Microsoft.VSTS.Common.AcceptanceCriteria': 'Edited the acceptance criteria',
  'System.Tags': 'Changed the tags',
  'System.AreaPath': 'Changed the area',
  'Microsoft.VSTS.Common.Priority': 'Changed the priority',
};

function hours(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function describe(before: WorkItem | undefined, after: WorkItem): string[] {
  if (!before) return ['Created'];
  const changes: string[] = [];
  const text = (field: string) => [fieldString(before, field), fieldString(after, field)];

  const [oldState, newState] = text('System.State');
  if (oldState !== newState) changes.push(`Moved to ${newState}`);

  const completed = 'Microsoft.VSTS.Scheduling.CompletedWork';
  const logged =
    (fieldNumber(after, completed) ?? 0) - (fieldNumber(before, completed) ?? 0);
  if (logged > 0) changes.push(`Logged ${hours(logged)} h`);
  else if (logged < 0) changes.push(`Took back ${hours(-logged)} h`);

  const remaining = 'Microsoft.VSTS.Scheduling.RemainingWork';
  const left = fieldNumber(after, remaining);
  // Closing an item empties its hours, which says nothing more.
  const emptied = left == null && oldState !== newState;
  if (logged === 0 && !emptied && left !== fieldNumber(before, remaining))
    changes.push(left == null ? 'Cleared remaining hours' : `Set ${hours(left)} h left`);

  const [oldOwner, newOwner] = text('System.AssignedTo');
  if (oldOwner !== newOwner)
    changes.push(newOwner ? `Assigned to ${newOwner}` : 'Unassigned');

  const [oldSprint, newSprint] = text('System.IterationPath');
  if (oldSprint !== newSprint)
    changes.push(`Moved to sprint ${newSprint!.split('\\').pop()}`);

  if (
    (fieldNumber(after, 'System.CommentCount') ?? 0) >
    (fieldNumber(before, 'System.CommentCount') ?? 0)
  )
    changes.push('Commented');

  for (const [field, label] of Object.entries(TEXT_FIELDS)) {
    const [old, current] = text(field);
    if (old !== current) changes.push(label);
  }
  return changes.length > 0 ? changes : [OTHER_CHANGE];
}

/**
 * Explains revisions (oldest first, as ADO lists them), newest first. The
 * oldest one is only described when it is the item's first; otherwise there is
 * nothing to compare it with, so load one more than you show.
 */
export function describeHistory(revisions: readonly WorkItem[]): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  revisions.forEach((revision, index) => {
    const before = revisions[index - 1];
    if (!before && revision.rev !== 1) return;
    entries.push({
      rev: revision.rev ?? index + 1,
      who: identityDisplayName(revision.fields?.['System.ChangedBy']),
      date: fieldString(revision, 'System.ChangedDate'),
      changes: describe(before, revision),
    });
  });
  return entries.reverse();
}
