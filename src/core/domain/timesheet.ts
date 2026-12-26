import type { WorkItem } from '../types/work-items';
import { escapeWiqlString } from './wiql';
import { fieldNumber, fieldString } from './work-item-fields';

const COMPLETED_WORK = 'Microsoft.VSTS.Scheduling.CompletedWork';

export const DEFAULT_DAILY_TARGET = 8;

/** The saved daily target, or the default when it's missing or makes no sense. */
export function parseDailyTarget(raw: string | null): number {
  const hours = Number(raw?.trim().replace(',', '.') || NaN);
  return hours > 0 && hours <= 24 ? Math.round(hours * 100) / 100 : DEFAULT_DAILY_TARGET;
}

export function startOfDay(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Items I changed recently, even if someone else changed them after me. ADO
 * works out @Today in its own time zone, so this starts a day early and
 * the caller applies the exact local day.
 */
export function buildTimesheetWiql(project: string, daysBack = 0): string {
  return (
    'SELECT [System.Id] FROM WorkItems ' +
    `WHERE [System.TeamProject] = '${escapeWiqlString(project.trim())}' ` +
    `AND EVER [System.ChangedBy] = @Me AND [System.ChangedDate] >= @Today - ${daysBack + 1} ` +
    'ORDER BY [System.ChangedDate] DESC'
  );
}

export function changedSince(item: WorkItem, since: Date): boolean {
  return Date.parse(fieldString(item, 'System.ChangedDate')) >= since.getTime();
}

/**
 * Hours a person added to Completed Work since `since`, from revisions in
 * order, oldest first. Taking hours back counts against it, so an undone log
 * leaves nothing. Never negative: correcting an earlier day isn't today's work.
 */
export function hoursLoggedSince(
  revisions: readonly WorkItem[],
  userId: string,
  since: Date,
): number {
  let hours = 0;
  revisions.forEach((revision, index) => {
    const before = revisions[index - 1];
    // Without the revision before it, only an item's very first one is a change.
    if (!before && revision.rev !== 1) return;
    const author = revision.fields?.['System.ChangedBy'];
    const mine =
      typeof author === 'object' && author !== null && 'id' in author
        ? author.id === userId
        : false;
    if (!mine || !changedSince(revision, since)) return;
    hours +=
      (fieldNumber(revision, COMPLETED_WORK) ?? 0) -
      (before ? (fieldNumber(before, COMPLETED_WORK) ?? 0) : 0);
  });
  return Math.max(0, Math.round(hours * 100) / 100);
}

export interface TimesheetEntry {
  item: WorkItem;
  hours: number;
}

export function timesheetTotal(entries: readonly TimesheetEntry[]): number {
  return Math.round(entries.reduce((sum, entry) => sum + entry.hours, 0) * 100) / 100;
}
